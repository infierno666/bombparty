import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import bombaGif from "../assets/bomba.gif";
import { loadCSV } from "../utils/loadCSV";

/* ------- Animaciones ------- */
const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { delayChildren: 0.2, staggerChildren: 0.1 }
    }
};

const itemVariants = {
    hidden: { y: 20, opacity: 0, scale: 0.95 },
    visible: {
        y: 0,
        opacity: 1,
        scale: 1,
        transition: { type: "spring", stiffness: 100, damping: 15 }
    }
};

export default function Room() {

    /* -----------------------------
       PARÁMETROS DE JUGADORES
    ------------------------------*/
    const [searchParams] = useSearchParams();
    const player1 = searchParams.get("p1") || "Jugador 1 (Host)";
    const player2 = searchParams.get("p2") || "Jugador 2";

    const players = [
        { name: player1, isHost: true },
        { name: player2, isHost: false }
    ];

    const isHost = true;
    const roomCode = "A1B2";

    /* -----------------------------
       TEMAS (CSV)
    ------------------------------*/
    const [themes, setThemes] = useState([]);
    const [selectedTheme, setSelectedTheme] = useState(null);

    const [words, setWords] = useState([]);
    const [loadingWords, setLoadingWords] = useState(false);
    const [loadingThemes, setLoadingThemes] = useState(true);

    const [errorThemes, setErrorThemes] = useState(null);
    const [errorWords, setErrorWords] = useState(null);

    useEffect(() => {
        async function fetchThemes() {
            try {
                const response = await fetch("/data/temas.csv");
                const text = await response.text();

                const lines = text
                    .split("\n")
                    .map(x => x.trim())
                    .filter(Boolean);

                const parsed = lines.slice(1).map((line) => {
                    const [id, nombre, archivo] = line.split(",");
                    return {
                        id,
                        nombre,
                        archivo: archivo?.trim()
                    };
                });

                setThemes(parsed);
                if (!selectedTheme && parsed.length > 0) {
                    setSelectedTheme(parsed[0].nombre);
                }
            } catch {
                setErrorThemes("No se pudo cargar temas.csv");
            } finally {
                setLoadingThemes(false);
            }
        }

        fetchThemes();
    }, []);

    /* --- Cargar palabras del tema seleccionado --- */
    useEffect(() => {
        if (!selectedTheme || themes.length === 0) return;

        const temaObj = themes.find(t => t.nombre === selectedTheme);
        if (!temaObj) return;

        setLoadingWords(true);
        setWords([]);
        setErrorWords(null);

        async function fetchWords() {
            try {
                const cleanFilename = temaObj.archivo.replace(/\r/g, "");
                const data = await loadCSV(`/data/${cleanFilename}`);
                setWords(data);
            } catch {
                setErrorWords(`No se pudo cargar: ${temaObj.archivo}`);
            } finally {
                setLoadingWords(false);
            }
        }

        fetchWords();
    }, [selectedTheme, themes]);

    /* -----------------------------
       OPCIONES DE JUEGO
    ------------------------------*/
    const modes = ["Clásico", "Bomba Rápida", "Infinito", "Contiene Sílaba"];
    const timeOptions = [10, 15, 20, 30, 45];
    const maxMissedTurnsOptions = [1, 2, 3, 4, 5, 10];
    const maxWordsOptions = [3, 5, 7, 10, 15, 25, 45, 60];

    const [selectedMode, setSelectedMode] = useState("Clásico");
    const [turnTime, setTurnTime] = useState(15);
    const [maxMissedTurns, setMaxMissedTurns] = useState(3);
    const [maxWordsToWin, setMaxWordsToWin] = useState(5);

    const [readyStates, setReadyStates] = useState([false, false]);
    const allReady = readyStates.every(r => r);

    const handleReady = (i) => {
        setReadyStates(prev => {
            const x = [...prev];
            x[i] = !x[i];
            return x;
        });
    };

    /* -----------------------------
       CORRECCIÓN: Ajustes automáticos por modo
    ------------------------------*/
    useEffect(() => {
        if (selectedMode === "Bomba Rápida") {
            setTurnTime(5);
        }
        else if (selectedMode === "Infinito") {
            setTurnTime(0);
        }
        // ✔ En modo Clásico NO cambiamos el tiempo → mantiene lo que el usuario eligió
    }, [selectedMode]);

    /* -----------------------------
       PARAMETROS FINAL PARA EL JUEGO
    ------------------------------*/
    const queryParams = new URLSearchParams({
        theme: selectedTheme || "",
        mode: selectedMode,
        time: String(turnTime),
        maxMissedTurns: String(maxMissedTurns),
        maxWordsToWin: String(maxWordsToWin),
        p1: player1,
        p2: player2,
        words: encodeURIComponent(JSON.stringify(words))
    }).toString();

    /* -----------------------------
       ESTILOS
    ------------------------------*/
    const optionButtonClasses = (isSelected) =>
        `flex-1 min-w-[70px] text-center py-2 px-3 rounded-xl text-sm font-semibold transition-all duration-300
        ${isSelected ? "bg-red-600 border-2 border-red-400 shadow-md scale-105"
            : "bg-white/10 hover:bg-white/20 border-2 border-transparent"}
        ${!isHost ? "opacity-70 cursor-not-allowed" : ""}`;

    const settingBlockClasses =
        "bg-white/10 backdrop-blur-lg p-5 rounded-2xl shadow-2xl border border-white/20 w-full";


    /* -----------------------------
       RENDER
    ------------------------------*/
    if (loadingThemes) return <div className="text-white p-10">Cargando temas...</div>;
    if (errorThemes) return <div className="text-red-400 p-10">{errorThemes}</div>;

    return (
        <motion.div
            className="min-h-screen flex flex-col items-center bg-gradient-to-br from-gray-900 via-black to-zinc-900 text-white pt-12 pb-24 px-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >

            <motion.h1 variants={itemVariants} className="text-5xl font-black text-red-500 mb-5">
                Sala <span className="text-white">Bomba</span>
            </motion.h1>

            {/* Código */}
            <motion.div variants={itemVariants} className="flex items-center bg-red-800/20 px-5 py-2 rounded-lg border border-red-500/50 mb-12">
                <span className="font-medium text-red-300 mr-3">CÓDIGO DE SALA:</span>
                <span className="font-mono text-3xl font-extrabold text-red-300">{roomCode}</span>
            </motion.div>

            <div className="flex flex-col lg:flex-row gap-10 w-full max-w-7xl">

                {/* ---------------- JUGADORES ---------------- */}
                <motion.div
                    className="flex flex-col gap-6 w-full lg:w-1/3 p-4 bg-black/30 rounded-2xl border border-gray-700/50"
                    initial={{ x: -50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                >
                    <h2 className="text-2xl font-bold text-gray-200 border-b pb-2 border-red-500/50">Jugadores</h2>

                    {players.map((p, i) => (
                        <motion.div key={i} variants={itemVariants}
                            className="bg-black/40 rounded-xl p-5 border-l-4 border-red-500 shadow-lg flex justify-between"
                        >
                            <div>
                                <span className="text-xl font-extrabold text-red-400">{p.name}</span>
                                {p.isHost && <span className="text-xs text-gray-400 bg-red-900/50 px-2 rounded-full block mt-1">HOST</span>}
                            </div>

                            <div className="flex flex-col items-end">
                                <div className={`h-3 w-3 rounded-full ${readyStates[i] ? "bg-green-500" : "bg-gray-500"}`} />
                                <span className="text-sm mt-1">{readyStates[i] ? "LISTO ✔" : "ESPERANDO..."}</span>

                                <button
                                    onClick={() => handleReady(i)}
                                    className={`mt-3 py-1.5 px-4 rounded-full text-sm font-semibold
                                        ${readyStates[i] ? "bg-red-600" : "bg-green-600"}`}
                                >
                                    {readyStates[i] ? "Quitar" : "Listo"}
                                </button>
                            </div>
                        </motion.div>
                    ))}

                    {/* Imagen bomba */}
                    <motion.div variants={itemVariants} className="relative w-44 h-44 mx-auto mt-8">
                        <img src={bombaGif} className="w-full h-full rounded-full border-4 border-red-500 shadow-2xl" />
                    </motion.div>
                </motion.div>

                {/* ---------------- CONFIGURACIONES ---------------- */}
                <motion.div
                    className="flex flex-col items-center gap-8 w-full lg:w-2/3 p-4"
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                >

                    <motion.div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl" variants={containerVariants}>

                        {/* ----- TEMAS ----- */}
                        <motion.div variants={itemVariants} className={settingBlockClasses}>
                            <h2 className="text-xl font-extrabold text-red-400">Tema del juego</h2>

                            {loadingWords && <p className="text-yellow-300 mt-2">Cargando palabras...</p>}
                            {errorWords && <p className="text-red-400 mt-2">{errorWords}</p>}

                            <div className="flex flex-wrap gap-2 mt-2">
                                {themes.map(t => (
                                    <button key={t.id}
                                        onClick={() => isHost && setSelectedTheme(t.nombre)}
                                        className={optionButtonClasses(selectedTheme === t.nombre)}
                                    >
                                        {t.nombre}
                                    </button>
                                ))}
                            </div>
                        </motion.div>

                        {/* ----- MODOS ----- */}
                        <motion.div variants={itemVariants} className={settingBlockClasses}>
                            <h2 className="text-xl font-extrabold text-red-400">Modo de juego</h2>
                            <div className="flex flex-wrap gap-2">
                                {modes.map(m => (
                                    <button
                                        key={m}
                                        onClick={() => isHost && setSelectedMode(m)}
                                        className={optionButtonClasses(selectedMode === m)}
                                    >
                                        {m}
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                        {/* ----- TIEMPO ----- */}
                        {selectedMode === "Clásico" && (
                            <motion.div variants={itemVariants} className={settingBlockClasses}>
                                <h2 className="text-xl font-extrabold text-red-400">Tiempo por turno</h2>
                                <div className="flex flex-wrap gap-2">
                                    {timeOptions.map(t => (
                                        <button
                                            key={t}
                                            onClick={() => isHost && setTurnTime(t)}
                                            className={optionButtonClasses(turnTime === t)}
                                        >
                                            {t}s
                                        </button>
                                    ))}
                                </div>
                            </motion.div>
                        )}

                        {/* ----- FALLOS ----- */}
                        <motion.div variants={itemVariants} className={settingBlockClasses + " md:col-span-2"}>
                            <h2 className="text-xl font-extrabold text-red-400">Máximo fallos</h2>
                            <div className="flex flex-wrap gap-2">
                                {maxMissedTurnsOptions.map(n => (
                                    <button
                                        key={n}
                                        onClick={() => isHost && setMaxMissedTurns(n)}
                                        className={optionButtonClasses(maxMissedTurns === n)}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </motion.div>

                        {/* ----- PALABRAS PARA GANAR ----- */}
                        <motion.div variants={itemVariants} className={settingBlockClasses + " md:col-span-2"}>
                            <h2 className="text-xl font-extrabold text-red-400">Palabras para ganar</h2>
                            <div className="flex flex-wrap gap-2">
                                {maxWordsOptions.map(n => (
                                    <button
                                        key={n}
                                        onClick={() => isHost && setMaxWordsToWin(n)}
                                        className={optionButtonClasses(maxWordsToWin === n)}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </motion.div>

                    </motion.div>

                </motion.div>
            </div>

            {/* ----- INICIAR ----- */}
            <Link
                to={allReady && words.length > 0 ? `/game?${queryParams}` : "#"}
                onClick={(e) => {
                    if (!allReady || words.length === 0) e.preventDefault();
                }}
            >
                <motion.button
                    disabled={!allReady || words.length === 0}
                    whileHover={{ scale: allReady ? 1.08 : 1 }}
                    whileTap={{ scale: 0.95 }}
                    className={`mt-16 w-64 px-12 py-4 rounded-full text-xl font-black uppercase
                        ${allReady && words.length > 0
                            ? "bg-green-600"
                            : "bg-gray-700 cursor-not-allowed"
                        }`}
                >
                    {loadingWords
                        ? "Cargando..."
                        : allReady
                            ? "¡Iniciar Partida!"
                            : "Esperando jugadores..."}
                </motion.button>
            </Link>

        </motion.div>
    );
}
