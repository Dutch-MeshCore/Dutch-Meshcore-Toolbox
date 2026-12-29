export default function Bullets({ items }: { items: readonly string[] }) {
  return <ul className="gs-tier-list">{items.map(text => <li key={text}>{text}</li>)}</ul>
}
