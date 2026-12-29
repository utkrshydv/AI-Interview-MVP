import { ChevronDownIcon } from "./Icons";

export const CollapsibleSection = ({
  id,
  title,
  icon,
  preview,
  count,
  complete,
  open,
  onToggle,
  actions,
  children,
}) => (
  <section id={id} className={`collapsible-card ${open ? "is-open" : "is-collapsed"}`}>
    <div className="collapsible-card__header">
      <button
        type="button"
        className="collapsible-card__toggle"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={onToggle}
      >
        <span className="collapsible-card__title-group">
          {icon && <span className="collapsible-card__icon">{icon}</span>}
          <span className="collapsible-card__title">{title}</span>
          {typeof count === "number" && (
            <span className="count-pill">{count}</span>
          )}
          {complete !== undefined && (
            <span
              className={`section-status-dot ${complete ? "is-complete" : ""}`}
              title={complete ? "Has content" : "Empty"}
              aria-hidden="true"
            />
          )}
        </span>
        {!open && preview && (
          <span className="collapsible-card__preview">{preview}</span>
        )}
        <ChevronDownIcon size={16} className="collapsible-card__chevron" />
      </button>
      {actions && <div className="collapsible-card__actions">{actions}</div>}
    </div>

    <div
      id={`${id}-body`}
      className="collapsible-card__body"
      hidden={!open}
    >
      {children}
    </div>
  </section>
);

export default CollapsibleSection;
