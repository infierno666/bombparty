import { motion } from "framer-motion";

export default function Modal({ open, onClose, children }) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
            {/* Fondo clickable */}
            <div className="absolute inset-0" onClick={onClose}></div>

            {/* Contenido */}
            <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={{ type: "spring", stiffness: 160 }}
                className="relative bg-zinc-900 border border-white/10 p-6 rounded-2xl shadow-[0_0_20px_#ff0000] w-full max-w-md"
            >
                {children}
            </motion.div>
        </div>
    );
}
