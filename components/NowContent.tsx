import NowLastUpdated from '@/components/NowLastUpdated';
import type { NowData } from '@/lib/now';

const H2 = 'text-2xl md:text-3xl font-semibold text-[#39FF14] mb-4';

/** The body of the /now page. Its text comes from data/now.json; "Job search" stays hand-written here. */
export default function NowContent({ data }: { data: NowData }) {
  return (
    <main className="relative min-h-screen pt-24 pb-20 px-6">
      <article className="max-w-[700px] mx-auto" style={{ fontSize: '1.0625rem', lineHeight: 1.75 }}>
        <header className="mb-12">
          <div className="mb-6">
            <NowLastUpdated date={data.lastUpdated} />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
            What I&apos;m doing now
          </h1>
          <p className="text-gray-400" style={{ fontSize: '1rem' }}>
            A snapshot of my current focus, inspired by the{' '}
            <a
              href="https://nownownow.com/about"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#39FF14] hover:underline"
            >
              /now page convention
            </a>
            . This file gets a small edit whenever priorities shift.
          </p>
        </header>

        {data.focus && (
          <section className="mb-12">
            <h2 className={H2}>
              Right now
            </h2>
            <p className="text-gray-200">{data.focus.text}</p>
          </section>
        )}

        <section className="mb-12">
          <h2 className={H2}>
            Job search
          </h2>
          <p className="text-gray-200 mb-4">
            Open to all types of roles. W2 preferred. Most of my
            experience is in streaming video, and lately in AI-native
            development and Chromecast.
          </p>
          <p className="text-gray-200">
            If you&apos;re reading this and the shape sounds right, reach
            me at{' '}
            <a href="mailto:walter@pollardjr.com" className="text-[#39FF14] hover:underline">
              walter@pollardjr.com
            </a>
            .
          </p>
        </section>

        {data.sections.map((section) => (
          <section key={section.title} className="mb-12">
            <h2 className={H2}>
              {section.title}
            </h2>
            <ul className="text-gray-200 space-y-3" style={{ listStyle: 'none', padding: 0 }}>
              {section.items.map((item) => (
                <li key={item.name ?? item.text}>
                  {item.name && (
                    <>
                      <strong className="text-white">{item.name}</strong>:{' '}
                    </>
                  )}
                  {item.text}
                </li>
              ))}
            </ul>
          </section>
        ))}

        <hr className="border-gray-700/40 my-12" />

        <footer className="text-gray-500" style={{ fontSize: '0.9375rem' }}>
          <p>
            Last edited{' '}
            <time dateTime={data.lastUpdated}>{data.lastUpdated}</time>. If
            something here looks out of date, that&apos;s on me. Ping me
            and I&apos;ll fix it.
          </p>
        </footer>
      </article>
    </main>
  );
}
