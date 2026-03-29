import { motion } from 'framer-motion';

// Botanical CSS illustration — layered organic shapes in moss + mustard
function BotanicalIllustration() {
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      {/* Base circle */}
      <div className="absolute inset-0 rounded-full bg-eggshell-dark opacity-50" />
      {/* Leaf 1 */}
      <div className="absolute top-2 left-6 w-14 h-20 bg-moss/20 rounded-tl-full rounded-br-full rotate-12" />
      {/* Leaf 2 */}
      <div className="absolute top-4 right-4 w-12 h-16 bg-moss/15 rounded-tl-full rounded-br-full -rotate-20" />
      {/* Flower center */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-mustard/50" />
      {/* Petal hints */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-4 h-8 bg-mustard/30 rounded-full -rotate-30" />
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-4 h-8 bg-mustard/30 rounded-full rotate-30" />
      <div className="absolute bottom-8 left-4 w-4 h-8 bg-moss/20 rounded-full rotate-60" />
    </div>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description,
  action,
  icon,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center py-16 px-8 text-center"
    >
      {icon ? (
        <div className="w-16 h-16 rounded-2xl bg-eggshell flex items-center justify-center mb-6 text-moss">
          {icon}
        </div>
      ) : (
        <BotanicalIllustration />
      )}

      <h3 className="font-display text-xl font-medium text-text-primary mb-2 italic">{title}</h3>
      {description && (
        <p className="text-text-hint text-sm max-w-xs leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

export default EmptyState;
