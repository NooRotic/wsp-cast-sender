/**
 * @jest-environment node
 */

/**
 * Runs the server-side shell scripts of the two deploy workflows against a throwaway folder tree.
 *
 * The scripts run on the web host in the folder that also holds other sites, so a wrong path deletes somebody
 * else's site. The scripts are read from the workflow files themselves: what is tested is what runs.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const WORKFLOWS = [
  {
    file: 'deploy-ssh.yml',
    secret: 'DEPLOY_PATH',
    cleanup: 'Clean up old backups (keep last 3)',
    keep: 3,
  },
  {
    file: 'deploy-staging.yml',
    secret: 'STAGING_DEPLOY_PATH',
    cleanup: 'Clean up old staging backups (keep last 2)',
    keep: 2,
  },
];

function read(file) {
  return fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', file), 'utf8');
}

/** The lines of one named step, from its "- name:" line up to the next step. */
function stepLines(text, name) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
  if (start === -1) throw new Error(`no step named "${name}"`);
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((line) => line.trim().startsWith('- name:'));
  return [lines[start], ...(next === -1 ? rest : rest.slice(0, next))];
}

/** The `script: |` block of a step, with the deploy path secret pointing at the current folder. */
function stepScript(workflow, name) {
  const lines = stepLines(read(workflow.file), name);
  const at = lines.findIndex((line) => /^\s*script: \|\s*$/.test(line));
  if (at === -1) throw new Error(`step "${name}" has no script block`);
  const indent = lines[at].indexOf('script:');
  const body = [];
  for (const line of lines.slice(at + 1)) {
    if (line.trim() !== '' && line.search(/\S/) <= indent) break;
    body.push(line);
  }
  const strip = Math.min(...body.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  const script = body.map((line) => line.slice(strip)).join('\n').split(`\${{ secrets.${workflow.secret} }}`).join('.');
  if (script.includes('${{')) throw new Error(`step "${name}" uses a value the test does not provide`);
  return `${script}\n`;
}

let root;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-'));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function put(file, text = 'x') {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
}

const has = (file) => fs.existsSync(path.join(root, file));
const contents = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const backups = () => fs.readdirSync(root).filter((name) => name.startsWith('senderApp-backup-')).sort();

function run(workflow, step) {
  return spawnSync('sh', ['-s'], { cwd: root, input: stepScript(workflow, step), encoding: 'utf8' });
}

/** A finished upload waiting beside the live site. */
function upload() {
  put('senderApp-new/index.html', 'new build');
  put('senderApp-new/.htaccess', 'new rules');
}

describe.each(WORKFLOWS)('$file', (workflow) => {
  describe('backup cleanup', () => {
    it('removes only the oldest backup folders and nothing beside them', () => {
      // Neighbouring sites that share names with things inside every backup.
      for (const site of ['resume', 'blog', 'portfolio']) put(`${site}/index.html`, site);
      put('senderApp/index.html', 'live');
      put('senderApp-03-03-2026/index.html', 'hand-made copy');
      const stamps = ['20260101_000000', '20260201_000000', '20260301_000000', '20260401_000000', '20260501_000000'];
      for (const stamp of stamps) {
        for (const inner of ['404', 'blog', 'resume', 'portfolio']) put(`senderApp-backup-${stamp}/${inner}/index.html`);
      }

      const result = run(workflow, workflow.cleanup);

      expect(result.status).toBe(0);
      for (const site of ['resume', 'blog', 'portfolio']) expect(contents(`${site}/index.html`)).toBe(site);
      expect(has('senderApp/index.html')).toBe(true);
      expect(has('senderApp-03-03-2026/index.html')).toBe(true);
      expect(backups()).toEqual(stamps.slice(-workflow.keep).map((stamp) => `senderApp-backup-${stamp}`));
    });

    it('does nothing when there are no backups', () => {
      put('resume/index.html', 'resume');

      expect(run(workflow, workflow.cleanup).status).toBe(0);
      expect(contents('resume/index.html')).toBe('resume');
    });
  });

  describe('upload and swap', () => {
    it('uploads beside the live site, never into it', () => {
      const step = stepLines(read(workflow.file), workflow.secret === 'DEPLOY_PATH' ? 'Upload files via SCP' : 'Upload files to staging via SCP');
      const target = step.find((line) => line.trim().startsWith('target:'));

      expect(target).toContain(`\${{ secrets.${workflow.secret} }}/senderApp-new/`);
    });

    it('empties a half-finished upload left by an earlier run', () => {
      put('senderApp/index.html', 'live');
      put('senderApp-new/stale.js');

      expect(run(workflow, 'Prepare the upload folder').status).toBe(0);
      expect(has('senderApp-new')).toBe(true);
      expect(has('senderApp-new/stale.js')).toBe(false);
      expect(contents('senderApp/index.html')).toBe('live');
    });

    it('puts a finished upload live, carries gifs and bgs over, and keeps the old build', () => {
      put('senderApp/index.html', 'old build');
      put('senderApp/gifs/a.gif', 'gif');
      put('senderApp/bgs/b.mp4', 'bg');
      upload();

      const result = run(workflow, 'Swap the new build into place');

      expect(result.status).toBe(0);
      expect(contents('senderApp/index.html')).toBe('new build');
      expect(contents('senderApp/gifs/a.gif')).toBe('gif');
      expect(contents('senderApp/bgs/b.mp4')).toBe('bg');
      expect(has('senderApp-new')).toBe(false);
      expect(backups()).toHaveLength(1);
      expect(contents(`${backups()[0]}/index.html`)).toBe('old build');
    });

    it.each(['index.html', '.htaccess'])('leaves the live site untouched when the upload lacks %s', (missing) => {
      put('senderApp/index.html', 'old build');
      upload();
      fs.rmSync(path.join(root, 'senderApp-new', missing));

      const result = run(workflow, 'Swap the new build into place');

      expect(result.status).not.toBe(0);
      expect(contents('senderApp/index.html')).toBe('old build');
      expect(backups()).toHaveLength(0);
    });

    it('takes gifs from the newest backup that has them when the live folder lost them', () => {
      put('senderApp/index.html', 'old build');
      put('senderApp-backup-20260101_000000/gifs/a.gif', 'older');
      put('senderApp-backup-20260201_000000/gifs/a.gif', 'newer');
      put('senderApp-backup-20260301_000000/index.html', 'no gifs here');
      upload();

      expect(run(workflow, 'Swap the new build into place').status).toBe(0);
      expect(contents('senderApp/gifs/a.gif')).toBe('newer');
    });
  });

  describe('rollback', () => {
    it('brings the previous build back and sets the failed one aside', () => {
      put('senderApp/index.html', 'broken build');
      put('senderApp-backup-20260101_000000/index.html', 'older build');
      put('senderApp-backup-20260201_000000/index.html', 'previous build');

      const result = run(workflow, 'Roll back to the previous build');

      expect(result.status).toBe(0);
      expect(contents('senderApp/index.html')).toBe('previous build');
      expect(contents('senderApp-failed/index.html')).toBe('broken build');
    });

    it('keeps the new build when there is nothing to go back to', () => {
      put('senderApp/index.html', 'only build');

      expect(run(workflow, 'Roll back to the previous build').status).not.toBe(0);
      expect(contents('senderApp/index.html')).toBe('only build');
    });

    it('runs only when a step failed after the swap succeeded', () => {
      const step = stepLines(read(workflow.file), 'Roll back to the previous build').map((line) => line.trim());

      expect(step).toContain("if: failure() && steps.swap.outcome == 'success'");
    });
  });
});
