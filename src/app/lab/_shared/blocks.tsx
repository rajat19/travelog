/**
 * Direction-agnostic versions of the site's MDX callouts (same names and default titles as
 * src/components/mdx). They only emit semantic class names; atlas.css, golden.css and
 * passport.css each give them a completely different body.
 */
function block(kind: string, defaultTitle: string) {
  return function Block({
    title = defaultTitle,
    children,
  }: {
    title?: string;
    children: React.ReactNode;
  }) {
    return (
      <aside className={`lab-block lab-block--${kind}`}>
        <p className="lab-block__title">{title}</p>
        <div className="lab-block__body">{children}</div>
      </aside>
    );
  };
}

export const blocks = {
  Tip: block('tip', 'Insider Tip'),
  Highlight: block('highlight', 'Highlights'),
  Itinerary: block('itinerary', 'Suggested Itinerary'),
  FoodGuide: block('food', 'Must-Try Eats'),
  GettingThere: block('getting-there', 'Getting There'),
  Accommodation: block('stay', 'Where I Stayed'),
  Budget: block('budget', 'Budget Breakdown'),
};
