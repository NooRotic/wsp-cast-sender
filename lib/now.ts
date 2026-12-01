/** Shape of data/now.json, the text of the /now page that /blogthis edits. */
export interface NowItem {
  /** Shown in bold before the text; the "Reading and learning" items have none. */
  name?: string;
  text: string;
}

export interface NowSection {
  title: string;
  items: NowItem[];
}

export interface NowData {
  /** ISO YYYY-MM-DD; the badge and the footer both show it. */
  lastUpdated: string;
  /** The "Right now" block above Job search; null hides it. */
  focus: { text: string; since: string } | null;
  sections: NowSection[];
}
