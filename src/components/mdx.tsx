/**
 * The callouts available inside MDX. They only emit semantic class names; atlas.css gives
 * each kind its body (a tip is a handwritten margin note, the rest are ruled ledger blocks).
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
      <aside className={`mdx-block mdx-block--${kind}`}>
        <p className="mdx-block__title">{title}</p>
        <div className="mdx-block__body">{children}</div>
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
