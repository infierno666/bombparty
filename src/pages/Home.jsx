import { motion } from "framer-motion";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import { Sparkle } from "lucide-react";


export function EpicBackground() {
    return (
        <div className="absolute inset-0 overflow-hidden">

            {/* Glow rojo central */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#ff4444_0%,_transparent_70%)] opacity-20 blur-3xl animate-pulse"></div>

            {/* Nebulosa izquierda */}
            <motion.div
                className="absolute -left-40 top-0 w-[80vw] h-[80vw] 
                bg-[radial-gradient(circle,_rgba(255,60,60,0.15)_0%,_transparent_70%)] blur-[120px]"
                animate={{ opacity: [0.15, 0.3, 0.15], scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 10, ease: "easeInOut" }}
            />

            {/* Nebulosa derecha */}
            <motion.div
                className="absolute -right-40 bottom-0 w-[80vw] h-[80vw] 
                bg-[radial-gradient(circle,_rgba(255,20,20,0.18)_0%,_transparent_70%)] blur-[120px]"
                animate={{ opacity: [0.2, 0.35, 0.2], scale: [1.1, 1.25, 1.1] }}
                transition={{ repeat: Infinity, duration: 14, ease: "easeInOut" }}
            />

            {/* Ligeras partículas de fondo */}
            <div className="absolute inset-0 opacity-10 pointer-events-none">
                {Array.from({ length: 18 }).map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-1 h-1 bg-red-500 rounded-full shadow-[0_0_6px_#ff2d2d]"
                        style={{
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                        }}
                        animate={{
                            opacity: [0, 1, 0],
                            y: [-20, 20],
                            scale: [0.2, 1, 0.2],
                        }}
                        transition={{
                            duration: 4 + Math.random() * 4,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: Math.random() * 3,
                        }}
                    />
                ))}
            </div>
        </div>
    );
}

// =======================
// HOME UI
// =======================
export default function Home() {
    const navigate = useNavigate();
    const [name1, setName1] = useState("");
    const [name2, setName2] = useState("");

    const generateRoomCode = () => {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let code = "";
        for (let i = 0; i < 4; i++)
            code += chars[Math.floor(Math.random() * chars.length)];
        return code;
    };

    const handleCreateRoom = () => {
        if (!name1.trim() || !name2.trim()) return;
        const code = generateRoomCode();

        navigate(
            `/room/${code}?p1=${encodeURIComponent(name1)}&p2=${encodeURIComponent(
                name2
            )}`
        );
    };

    return (
        <div className="min-h-screen w-full bg-black text-white flex flex-col items-center justify-center relative overflow-hidden">

            {/* Animaciones extras */}
            <style jsx="true">{`
        .animate-spin-slow {
          animation: spin 30s linear infinite;
        }
      `}</style>

            {/* Fondo */}
            <EpicBackground />


            {/* Logo */}
            <motion.img
                src={logo}
                alt="Bomb Party Logo"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7 }}
                className="w-56 sm:w-72 md:w-96 drop-shadow-[0_0_14px_#ff2d2d] relative z-10 mb-6"
            />

            {/* Tarjeta principal */}
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-[90%] max-w-md backdrop-blur-xl  p-8 flex flex-col gap-6"
            >
                <h2 className="text-center text-2xl font-extrabold text-red-400 tracking-wide drop-shadow-[0_0_4px_#ff2d2d]">
                    Crear Sala
                </h2>

                {/* Inputs */}
                <div className="flex flex-col gap-4">
                    <div>
                        <label className="text-sm font-semibold text-gray-300">
                            Jugador 1
                        </label>
                        <input
                            value={name1}
                            onChange={(e) => setName1(e.target.value)}
                            placeholder="Nombre jugador 1..."
                            className="w-full mt-1 px-4 py-3 rounded-xl bg-black/50 border border-white/20 text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 transition-all"
                        />
                    </div>

                    <div>
                        <label className="text-sm font-semibold text-gray-300">
                            Jugador 2
                        </label>
                        <input
                            value={name2}
                            onChange={(e) => setName2(e.target.value)}
                            placeholder="Nombre jugador 2..."
                            className="w-full mt-1 px-4 py-3 rounded-xl bg-black/50 border border-white/20 text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 transition-all"
                        />
                    </div>
                </div>

                {/* Botón */}
                <motion.button
                    whileHover={{ scale: name1 && name2 ? 1.05 : 1 }}
                    whileTap={{ scale: name1 && name2 ? 0.95 : 1 }}
                    disabled={!name1.trim() || !name2.trim()}
                    onClick={handleCreateRoom}
                    className={`w-full py-3 rounded-xl font-bold text-lg transition-all shadow-[0_0_10px_#000] ${!name1.trim() || !name2.trim()
                        ? "bg-gray-700 cursor-not-allowed opacity-50"
                        : "bg-red-600 hover:bg-red-700 shadow-[0_0_14px_#ff2d2d99]"
                        }`}
                >
                    Crear Sala
                </motion.button>
            </motion.div>

            {/* Luz desde abajo */}
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-red-800/40 to-transparent blur-2xl pointer-events-none" />
        </div>
    );
}
