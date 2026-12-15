export const Num = ({ children }) => (
  <>{String(children ?? '').split(/([\d.,]+)/).map((p, i) => (i % 2 ? <b key={i} className="font-bold">{p}</b> : p))}</>
);
