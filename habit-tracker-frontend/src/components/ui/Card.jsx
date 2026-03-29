export function Card({ className = '', children, hover = false, ...props }) {
  return (
    <div
      className={`card p-6 ${hover ? 'transition-shadow duration-200 hover:shadow-card-hover cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
