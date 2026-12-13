import { Breadcrumbs, type Crumb } from "@/components/public/breadcrumbs";

export function PageIntro({ title, intro, eyebrow, crumbs }: { title: string; intro?: string; eyebrow?: string; crumbs: Crumb[] }) {
  return (
    <header className="site-container pt-8 pb-10 md:pt-10 md:pb-14">
      <Breadcrumbs items={crumbs} />
      <div className="mt-8 max-w-3xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="heading-display">{title}</h1>
        {intro && <p className="mt-5 max-w-2xl text-[1.08rem] leading-relaxed text-stone">{intro}</p>}
      </div>
    </header>
  );
}
