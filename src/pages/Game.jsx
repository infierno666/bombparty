import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { loadCSV } from "../utils/loadCSV"; // Asegúrate que esta función esté implementada
const vowels = ["A", "E", "I", "O", "U"];

// Sílabas simples consonante + vocal
const consonants = ["T", "C", "L", "M", "P", "B", "F", "G", "D", "R", "S", "N"];

// Combinaciones consonánticas frecuentes en español (sílabas iniciales)
const combos = [
    "PL", "PR", "BL", "BR", "CL", "CR",
    "DR", "FL", "FR", "GL", "GR", "TR",
    "CH", "LL", "RR"
];

// Sílabas vocales simples
const vowelSyllables = [...vowels];

// Construimos sílabas consonante + vocal
const simpleSyllables = consonants.flatMap(c => vowels.map(v => c + v));

// Construimos sílabas combos + vocal
const comboSyllables = combos.flatMap(c => vowels.map(v => c + v));

// Sílaba con vocales repetidas comunes como "ama", "amo", "ami"
const vocalCombos = ["AMA", "AMO", "AMI", "EMO", "EMI", "IMO", "UMO", "UMI"];

// Juntamos todas las sílabas en un solo arreglo
const syllables = [
    ...vowelSyllables,
    ...simpleSyllables,
    ...comboSyllables,
    ...vocalCombos
];

function getRandomSyllable() {
    return syllables[Math.floor(Math.random() * syllables.length)];
}

function isValidWord(word, syllable, usedWords, mode) {
    if (!word) return false;
    const w = word.trim().toUpperCase();

    if (usedWords.includes(w)) return false;

    if (mode === "Clásico") {
        // palabra debe comenzar con sílaba
        if (!w.startsWith(syllable)) return false;
    } else if (mode === "Contiene") {
        // palabra solo debe contener la sílaba
        if (!w.includes(syllable)) return false;
    } else {
        // otro modo, puede validar según convenga
    }
    return true;
}

export default function Game() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    // Parámetros recibidos por URL
    const theme = searchParams.get("theme") || "Animales";
    const mode = searchParams.get("mode") || "Clásico";

    // Validar y forzar tiempo infinito si modo es Infinito
    const paramTime = parseInt(searchParams.get("time"));
    const maxTime = mode.toLowerCase() === "infinito" ? 0 : (isNaN(paramTime) ? 15 : paramTime);

    const player1 = searchParams.get("p1") || "Jugador 1";
    const player2 = searchParams.get("p2") || "Jugador 2";

    const paramMaxMissed = parseInt(searchParams.get("maxMissedTurns"));
    const maxMissedTurns = isNaN(paramMaxMissed) ? 3 : paramMaxMissed;

    const paramMaxWords = parseInt(searchParams.get("maxWordsToWin"));
    const maxWordsToWin = isNaN(paramMaxWords) ? 5 : paramMaxWords;

    // Estados de juego
    const playersInitial = [
        { name: player1, id: 1, words: [], missedTurns: 0 },
        { name: player2, id: 2, words: [], missedTurns: 0 },
    ];

    const [players, setPlayers] = useState(playersInitial);
    const [turnIndex, setTurnIndex] = useState(0);
    const [syllable, setSyllable] = useState(getRandomSyllable());
    const [time, setTime] = useState(maxTime);
    const [word, setWord] = useState("");
    const [usedWords, setUsedWords] = useState([]);
    const [message, setMessage] = useState("");
    const [gameOver, setGameOver] = useState(false);
    const [winner, setWinner] = useState(null);
    const [bombExploding, setBombExploding] = useState(false);
    const timerRef = useRef(null);

    // Estado para palabras cargadas desde CSV según tema
    const [validWords, setValidWords] = useState([]);
    const [loadingWords, setLoadingWords] = useState(true);
    const [errorLoadingWords, setErrorLoadingWords] = useState(null);

    // Cargar palabras del tema desde CSV cuando cambia el tema
    useEffect(() => {
        async function fetchWords() {
            setLoadingWords(true);
            setErrorLoadingWords(null);
            try {
                const filename = theme.toLowerCase() + ".csv";

                const data = await loadCSV(`/data/${filename}`);

                setValidWords(data.map(w => w.trim().toUpperCase()));

            } catch (err) {
                setErrorLoadingWords(`Error al cargar las palabras para tema "${theme}".`);
            } finally {
                setLoadingWords(false);
            }
        }

        fetchWords();
    }, [theme]);

    // Temporizador para modo con tiempo limitado
    useEffect(() => {
        if (gameOver) return;

        if (maxTime === 0) {
            // Tiempo infinito, no descontar
            setTime(0);
            return;
        }

        if (time <= 0) {
            if (mode.toLowerCase() === "bomba rápida") {
                setBombExploding(true);
                setMessage("¡La bomba explotó! Turno perdido.");
                setTimeout(() => {
                    setBombExploding(false);
                    handleMissedTurn();
                }, 2000);
            } else {
                handleMissedTurn();
            }
            return;
        }

        timerRef.current = setTimeout(() => {
            setTime(time - 0.1);
        }, 100);

        return () => clearTimeout(timerRef.current);
    }, [time, gameOver, mode, maxTime]);

    // Reiniciar sílaba y tiempo al cambiar turno
    useEffect(() => {
        if (gameOver) return;

        setSyllable(getRandomSyllable());
        setWord("");
        setMessage("");
        setTime(maxTime);
    }, [turnIndex, maxTime, gameOver]);

    // Cambiar turno (función reutilizable)
    const nextTurn = () => {
        setTurnIndex((prev) => (prev + 1) % players.length);
    };

    // Manejar turno perdido (palabra inválida o tiempo agotado)
    const handleMissedTurn = () => {
        setMessage(`¡Turno perdido! La palabra no fue válida o el tiempo terminó.`);

        setPlayers((prevPlayers) => {
            const newPlayers = [...prevPlayers];
            newPlayers[turnIndex] = {
                ...newPlayers[turnIndex],
                missedTurns: newPlayers[turnIndex].missedTurns + 1,
            };
            return newPlayers;
        });

        nextTurn();
    };

    // Validar condición fin de partida
    useEffect(() => {
        if (gameOver) return;

        // Alguien alcanzó las palabras necesarias
        const someoneReachedWords = players.some((p) => p.words.length >= maxWordsToWin);

        // Alguien perdió por turnos perdidos
        const someoneLostByMissedTurns = players.some(
            (p) => p.missedTurns >= maxMissedTurns
        );

        if (someoneReachedWords || someoneLostByMissedTurns) {
            setGameOver(true);

            if (someoneLostByMissedTurns) {
                const loser = players.find((p) => p.missedTurns >= maxMissedTurns);
                const winnerPlayer = players.find((p) => p.id !== loser.id);
                setWinner(winnerPlayer);
                setMessage(
                    `Jugador ${loser.name} perdió por acumular ${maxMissedTurns} turnos perdidos.`
                );
            } else {
                const winnerPlayer = players.reduce((max, p) =>
                    p.words.length > max.words.length ? p : max
                );
                setWinner(winnerPlayer);
                setMessage(`Jugador ${winnerPlayer.name} ganó por alcanzar ${maxWordsToWin} palabras.`);
            }
        }
    }, [players, maxMissedTurns, maxWordsToWin, gameOver]);

    // Enviar palabra
    const handleSubmit = (e) => {
        e.preventDefault();

        if (bombExploding || gameOver) return;

        const trimmedWord = word.trim().toUpperCase();
        if (!isValidWord(trimmedWord, syllable, usedWords, mode)) {
            setMessage(
                mode === "Contiene Sílaba"
                    ? `Palabra inválida. Debe contener "${syllable}" y no haberse usado antes.`
                    : `Palabra inválida. Debe comenzar con "${syllable}" y no haberse usado antes.`
            );
            return;
        }

        // Validar que la palabra esté en las palabras válidas cargadas del CSV (si hay palabras cargadas)
        if (validWords.length > 0 && !validWords.includes(trimmedWord)) {
            setMessage("Palabra no está en la lista del tema seleccionado.");
            return;
        }

        setUsedWords((prev) => [...prev, trimmedWord]);

        setPlayers((prevPlayers) => {
            const newPlayers = [...prevPlayers];
            newPlayers[turnIndex] = {
                ...newPlayers[turnIndex],
                words: [...newPlayers[turnIndex].words, trimmedWord],
            };
            return newPlayers;
        });

        setMessage("¡Palabra aceptada!");
        nextTurn();
    };

    // NUEVA FUNCIÓN: Pasar turno sin cambiar turno ni tiempo
    const handlePass = () => {
        if (gameOver || bombExploding || loadingWords) return;

        setSyllable(getRandomSyllable());
        setWord("");
        setMessage("Has pasado la sílaba, sigue jugando.");
        // NO cambia tiempo ni turno
    };

    const displayUsedWords = usedWords.map((w) => w.toUpperCase());

    if (gameOver) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white px-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-red-900/80 rounded-3xl p-8 sm:p-10 shadow-lg text-center max-w-xl w-full"
                >
                    <h1 className="text-3xl sm:text-4xl font-extrabold mb-4">
                        ¡Partida Terminada!
                    </h1>
                    <p className="text-xl sm:text-2xl mb-6">
                        Ganador:{" "}
                        <span className="text-red-400 font-bold">{winner?.name}</span>
                    </p>
                    <p className="mb-6 text-sm sm:text-base">
                        Palabras válidas: {winner?.words.length} <br />
                        {/* Puedes añadir más estadísticas aquí */}
                    </p>
                    <button
                        onClick={() => navigate("/")}
                        className="px-6 sm:px-8 py-3 bg-red-600 rounded-xl font-bold hover:bg-red-700 transition"
                    >
                        Volver al Inicio
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col items-center bg-gradient-to-b from-black via-gray-900 to-zinc-900 text-white relative overflow-hidden px-4 py-8">
            {/* Header jugadores y datos */}
            <div className="w-full max-w-5xl flex flex-col items-center py-4 sm:py-6">
                {/* Contenedor de jugadores */}
                <div className="w-full grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8 px-0 sm:px-4">
                    {players.map((p, i) => (
                        <motion.div
                            key={p.id}
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                            className={`p-3 md:px-4 md:py-3 rounded-xl border transition-all duration-300 ${turnIndex === i
                                    ? "border-green-500 bg-white/10 shadow-[0_0_15px_#22ff22] transform scale-105"
                                    : "border-white/20 bg-white/5"
                                }`}
                        >
                            <span className="font-bold text-lg md:text-xl">{p.name}</span>
                            {turnIndex === i && (
                                <span className="ml-2 text-green-400 font-semibold text-sm md:text-base">(Tu Turno)</span>
                            )}
                            <div className="mt-1 text-xs md:text-sm opacity-80">
                                Palabras: {p.words.length} | Fallos:{" "}
                                <span className={p.missedTurns >= maxMissedTurns - 1 ? "text-red-400 font-bold" : ""}>
                                    {p.missedTurns}
                                </span>
                                /{maxMissedTurns}
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Info del juego */}
                <div className="mt-6 text-sm md:text-lg opacity-80 text-center px-2">
                    Tema: <span className="font-bold text-red-400">{theme}</span> |{" "}
                    Modo: <span className="font-bold text-red-400">{mode}</span> | Tiempo:{" "}
                    <span className="font-bold text-red-400">{maxTime === 0 ? "∞" : `${maxTime}s`}</span> | Máx fallos:{" "}
                    <span className="font-bold text-red-400">{maxMissedTurns}</span> | Palabras para ganar:{" "}
                    <span className="font-bold text-red-400">{maxWordsToWin}</span>
                </div>
            </div>

            {/* Sílaba Central */}
            <motion.div
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 140 }}
                className="text-6xl sm:text-7xl md:text-8xl font-extrabold tracking-wider drop-shadow-[0_0_20px_#ff4747] mt-8 text-red-500"
            >
                {syllable}
            </motion.div>

            {/* Bomba y temporizador */}
            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 120 }}
                className="relative flex flex-col items-center mt-6"
            >
                {/* Efecto de resplandor */}
                <div
                    className={`absolute inset-0 blur-2xl rounded-full transition-colors duration-500 ${bombExploding ? "bg-red-900/80" : "bg-red-500/40"
                        }`}
                ></div>

                {/* Bomba visual */}
                <motion.div
                    animate={{
                        rotate: bombExploding ? [0, 20, -20, 20, -20, 0] : [-4, 4, -4],
                        scale: bombExploding ? [1, 1.2, 0.8, 1.3, 0.7, 1] : 1,
                    }}
                    transition={{ repeat: bombExploding ? 2 : Infinity, duration: bombExploding ? 0.3 : 1.1 }}
                    className="w-36 h-36 sm:w-44 sm:h-44 bg-black rounded-full border-4 shadow-[0_0_25px_#ff4545] flex items-center justify-center text-5xl sm:text-6xl select-none relative z-10"
                    style={{
                        borderColor: time < 1.5 && maxTime > 0 ? "#ff0000" : "#ff4747",
                        boxShadow: time < 1 && maxTime > 0 ? "0 0 40px #ff0000" : "0 0 25px #ff4545",
                    }}
                >
                    💣
                </motion.div>

                {/* Texto del tiempo */}
                <p
                    className={`mt-4 text-2xl sm:text-3xl font-bold drop-shadow-[0_0_10px_red] transition-colors duration-300 ${time < 5 && maxTime > 0 ? "text-red-600" : "text-red-400"
                        }`}
                >
                    {maxTime === 0 ? "∞" : time.toFixed(1)}s
                </p>

                {/* Barra de progreso */}
                <div className="mt-3 w-40 sm:w-48 h-2 sm:h-3 bg-white/20 rounded-full overflow-hidden border border-white/20">
                    <motion.div
                        style={{ width: maxTime === 0 ? "100%" : `${(time / maxTime) * 100}%` }}
                        className="h-full bg-red-500 transition-all duration-100 ease-linear"
                    />
                </div>
            </motion.div>

            {/* Input para palabra y botones */}
            <form
                onSubmit={handleSubmit}
                className="mt-10 w-full max-w-xl flex flex-col sm:flex-row gap-3 sm:gap-4 items-center px-2"
            >
                <input
                    type="text"
                    value={word}
                    onChange={(e) => setWord(e.target.value)}
                    className="flex-grow w-full px-4 py-3 sm:px-6 sm:py-4 text-lg sm:text-xl rounded-xl bg-black/40 border border-white/20 focus:ring-2 focus:ring-red-500 outline-none transition placeholder:text-gray-500"
                    placeholder={`Palabra que empiece con "${syllable}"`}
                    disabled={gameOver || bombExploding || loadingWords}
                    autoFocus
                    spellCheck={false}
                    autoComplete="off"
                />
                <button
                    type="submit"
                    disabled={
                        !word.trim() ||
                        !isValidWord(word, syllable, usedWords, mode) ||
                        bombExploding ||
                        loadingWords
                    }
                    className={`w-full sm:w-auto px-6 py-3 sm:py-4 rounded-xl font-bold text-lg transition shadow-lg ${!word.trim() || !isValidWord(word, syllable, usedWords, mode) || bombExploding || loadingWords
                            ? "bg-gray-700/70 text-gray-400 cursor-not-allowed"
                            : "bg-red-600 hover:bg-red-700 transform hover:scale-[1.02]"
                        }`}
                >
                    {loadingWords ? "Cargando palabras..." : "Enviar"}
                </button>

                {/* Botón para pasar sílaba */}
                <button
                    type="button"
                    onClick={handlePass}
                    disabled={gameOver || bombExploding || loadingWords}
                    className="w-full sm:w-auto px-6 py-3 sm:py-4 rounded-xl font-bold text-lg bg-yellow-600 hover:bg-yellow-700 transition shadow-lg disabled:bg-yellow-400 disabled:text-gray-300 disabled:cursor-not-allowed"
                >
                    Pasar
                </button>
            </form>

            {/* Mensaje estado */}
            {message && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-6 text-center text-red-400 font-semibold text-base sm:text-lg"
                >
                    {message}
                </motion.div>
            )}

            {/* Palabras usadas */}
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="mt-10 sm:mt-16 w-full max-w-4xl bg-white/5 p-4 sm:p-6 rounded-2xl border border-white/10 backdrop-blur-md shadow-2xl"
            >
                <h2 className="text-xl font-bold mb-4 opacity-90 text-red-300">
                    Palabras usadas ({displayUsedWords.length})
                </h2>
                <div className="max-h-64 overflow-y-auto pr-2">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {displayUsedWords.map((w, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: i * 0.05 }}
                                className="px-4 py-2 bg-black/30 rounded-xl border border-white/10 text-sm sm:text-base font-medium truncate"
                            >
                                {w}
                            </motion.div>
                        ))}
                    </div>
                </div>
            </motion.div>

            {/* Mostrar error si falla carga palabras */}
            {errorLoadingWords && (
                <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-red-700 text-white px-4 py-2 rounded shadow-lg z-50">
                    {errorLoadingWords}
                </div>
            )}
        </div>
    );
}
