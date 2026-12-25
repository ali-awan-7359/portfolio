/** A stretch of open road that carries the title of whatever comes next. */
export default function Stop({ id, title, road, shot }: { id?: string; title?: string; road: string; shot: string }) {
  return (
    <div id={id} className="stop" data-road={road} data-shot={shot} data-next={title}>
      {title && <h2 className="wrap">{title}</h2>}
    </div>
  );
}
