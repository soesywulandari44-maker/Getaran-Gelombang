import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { GAME_CONFIG, type LevelConfig, type MatchPair, type Question } from './gameConfig';
import { BiomeBanner, QuestionVisual } from './gameVisuals';

type ScreenState = 'WELCOME' | 'MAP' | 'PLAYING' | 'LEVEL_SUMMARY' | 'FINAL_REPORT';
type GuideMood = 'happy' | 'thinking' | 'cheer' | 'oops';

interface LevelResult {
  stars: number;
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
}

interface AnswerRecord {
  questionId: string;
  levelId: number;
  tpCode: string;
  levelName: string;
  prompt: string;
  isCorrect: boolean;
  studentAnswer: string;
  correctAnswer: string;
  explanation: string;
}

interface LevelSummaryData {
  level: LevelConfig;
  correctCount: number;
  totalCount: number;
  percent: number;
  passed: boolean;
  stars: number;
  outOfLives: boolean;
}

interface LeaderboardEntry {
  name: string;
  kelas: string;
  score: number;
  stars: number;
  date: string;
}

interface FeedbackState {
  isCorrect: boolean;
  earnedPoints: number;
  speedBonus: number;
  multiplier: number;
  studentAnswerText: string;
  correctAnswerText: string;
  explanation: string;
}

interface GameState {
  screen: ScreenState;
  playerName: string;
  playerClass: string;
  score: number;
  levelStartScore: number;
  currentLevelId: number;
  unlockedLevel: number;
  lives: number;
  streak: number;
  maxStreak: number;
  badges: string[];
  levelResults: Record<number, LevelResult>;
  history: AnswerRecord[];
  activeQueue: Question[];
  activeIndex: number;
  questionStartTime: number;
  hintLevelUsed: number;
  answeredCurrent: boolean;
  lastFeedback: FeedbackState | null;
  lastLevelSummary: LevelSummaryData | null;
  sliderValue: number | null;
}

const createDefaultState = (): GameState => ({
  screen: 'WELCOME',
  playerName: '',
  playerClass: '8A',
  score: 0,
  levelStartScore: 0,
  currentLevelId: 1,
  unlockedLevel: 1,
  lives: GAME_CONFIG.maxLives,
  streak: 0,
  maxStreak: 0,
  badges: [],
  levelResults: {},
  history: [],
  activeQueue: [],
  activeIndex: 0,
  questionStartTime: Date.now(),
  hintLevelUsed: 0,
  answeredCurrent: false,
  lastFeedback: null,
  lastLevelSummary: null,
  sliderValue: null,
});

function safeGetStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getStreakMultiplier(streakCount: number): number {
  for (const rule of GAME_CONFIG.streakMultipliers) {
    if (streakCount >= rule.minStreak) return rule.multiplier;
  }
  return 1;
}

function getSpeedBonus(secondsElapsed: number, hintUsed: number): number {
  if (hintUsed >= 2) return 0;
  let bonus = 0;
  for (const rule of GAME_CONFIG.speedBonusRules) {
    if (secondsElapsed <= rule.maxSeconds) {
      bonus = rule.bonus;
      break;
    }
  }
  if (hintUsed === 1) {
    bonus = Math.min(bonus, 2);
  }
  return bonus;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = safeGetStorage<Partial<GameState>>(GAME_CONFIG.storageKeyState);
    if (saved && saved.playerName) {
      return { ...createDefaultState(), ...saved };
    }
    return createDefaultState();
  });

  const [nameInput, setNameInput] = useState<string>(() => gameState.playerName);
  const [classInput, setClassInput] = useState<string>(() => gameState.playerClass || '8A');
  const [welcomeError, setWelcomeError] = useState<string>('');
  const [numericValue, setNumericValue] = useState<string>('');
  const [numericWarn, setNumericWarn] = useState<string>('');
  const [matchWarn, setMatchWarn] = useState<boolean>(false);

  const [shuffledLeft, setShuffledLeft] = useState<Array<{ id: string; text: string }>>([]);
  const [shuffledRight, setShuffledRight] = useState<Array<{ id: string; text: string }>>([]);
  const [matchSelectionLeft, setMatchSelectionLeft] = useState<string | null>(null);
  const [matchAssignments, setMatchAssignments] = useState<Record<number, string>>({});
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const [guideMessage, setGuideMessage] = useState<string>(
    `Selamat datang! Ayo jelajahi dunia getaran, gelombang, cahaya, dan alat optik bersama ${GAME_CONFIG.guideName} di ${GAME_CONFIG.schoolName}!`
  );
  const [guideMood, setGuideMood] = useState<GuideMood>('happy');
  const [photoError, setPhotoError] = useState<boolean>(false);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState<boolean>(true);
  const [showRestartModal, setShowRestartModal] = useState<boolean>(false);
  const [badgeToast, setBadgeToast] = useState<{ icon: string; title: string; desc: string } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    const saved = safeGetStorage<LeaderboardEntry[]>(GAME_CONFIG.storageKeyScores);
    return Array.isArray(saved) ? saved : [];
  });

  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const playSound = useCallback(
    (kind: 'click' | 'correct' | 'wrong' | 'levelup' | 'badge') => {
      if (isMuted) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        const playTone = (freq: number, offset: number, duration: number, type: OscillatorType, gainVal: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(gainVal, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + duration);
        };

        if (kind === 'click') {
          playTone(520, 0, 0.06, 'triangle', 0.05);
        } else if (kind === 'correct') {
          playTone(523.25, 0, 0.09, 'triangle', 0.08);
          playTone(659.25, 0.08, 0.14, 'triangle', 0.08);
        } else if (kind === 'wrong') {
          playTone(260, 0, 0.12, 'sawtooth', 0.05);
          playTone(196, 0.1, 0.16, 'sawtooth', 0.05);
        } else if (kind === 'levelup') {
          playTone(523.25, 0, 0.1, 'triangle', 0.08);
          playTone(659.25, 0.1, 0.1, 'triangle', 0.08);
          playTone(783.99, 0.2, 0.1, 'triangle', 0.08);
          playTone(1046.5, 0.3, 0.28, 'triangle', 0.09);
        } else if (kind === 'badge') {
          playTone(659.25, 0, 0.08, 'sine', 0.08);
          playTone(880, 0.08, 0.18, 'sine', 0.09);
        }
      } catch {
        // Abaikan jika audio diblokir browser
      }
    },
    [isMuted]
  );

  const launchConfetti = useCallback(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#16a34a', '#0284c7', '#f59e0b', '#ef4444', '#22c55e'];
    const pieces = Array.from({ length: 65 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      size: 7 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frames = 0;
    const tick = () => {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      });
      if (frames < 110) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };
    requestAnimationFrame(tick);
  }, []);

  const syncBacksound = useCallback(
    (screen: ScreenState, musicOn: boolean, muted: boolean) => {
      const bgm = bgmRef.current;
      if (!bgm) return;
      bgm.loop = true;
      bgm.volume = 0.35;
      const isAdventureActive = screen === 'MAP' || screen === 'PLAYING' || screen === 'LEVEL_SUMMARY';
      if (isAdventureActive && musicOn && !muted) {
        const p = bgm.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Menunggu interaksi pengguna
          });
        }
      } else {
        bgm.pause();
        if (screen === 'WELCOME' || screen === 'FINAL_REPORT') {
          bgm.currentTime = 0;
        }
      }
    },
    []
  );

  // Simpan state & sinkronkan musik latar
  useEffect(() => {
    safeSetStorage(GAME_CONFIG.storageKeyState, gameState);
    syncBacksound(gameState.screen, isMusicEnabled, isMuted);
  }, [gameState, isMusicEnabled, isMuted, syncBacksound]);

  // Jika reload di tengah petualangan, mulai backsound pada interaksi pertama
  useEffect(() => {
    const resumeOnGesture = () => {
      syncBacksound(gameState.screen, isMusicEnabled, isMuted);
    };
    document.addEventListener('pointerdown', resumeOnGesture, { once: true });
    document.addEventListener('keydown', resumeOnGesture, { once: true });
    return () => {
      document.removeEventListener('pointerdown', resumeOnGesture);
      document.removeEventListener('keydown', resumeOnGesture);
    };
  }, [gameState.screen, isMusicEnabled, isMuted, syncBacksound]);

  const currentQuestion = gameState.activeQueue[gameState.activeIndex];

  // Siapkan kartu acak saat masuk soal drag_match atau reset input saat soal berganti
  useEffect(() => {
    if (gameState.screen !== 'PLAYING' || !currentQuestion) return;
    if (currentQuestion.type === 'drag_match') {
      const pairs: MatchPair[] = currentQuestion.pairs || [];
      setShuffledLeft(shuffleArray(pairs.map((p) => ({ id: p.id, text: p.left }))));
      setShuffledRight(shuffleArray(pairs.map((p) => ({ id: p.id, text: p.right }))));
      setMatchSelectionLeft(null);
      setMatchAssignments({});
      setMatchWarn(false);
    }
    if (currentQuestion.type === 'numeric_input' && !gameState.answeredCurrent) {
      setNumericValue('');
      setNumericWarn('');
    }
  }, [gameState.screen, gameState.activeIndex, currentQuestion?.id]);

  const totalStars = useMemo(
    () => Object.values(gameState.levelResults).reduce((sum, r) => sum + (r.stars || 0), 0),
    [gameState.levelResults]
  );

  const saveScoreToLeaderboard = useCallback(
    (name: string, kelas: string, score: number, stars: number) => {
      if (!name.trim()) return;
      setLeaderboard((prev) => {
        const next = [
          ...prev,
          {
            name: name.trim(),
            kelas: kelas.trim() || '8',
            score,
            stars,
            date: new Date().toLocaleDateString('id-ID'),
          },
        ]
          .sort((a, b) => b.score - a.score || b.stars - a.stars)
          .slice(0, GAME_CONFIG.leaderboardLimit);
        safeSetStorage(GAME_CONFIG.storageKeyScores, next);
        return next;
      });
    },
    []
  );

  const triggerBadge = useCallback(
    (badgeId: string, currentBadges: string[]): string[] => {
      if (currentBadges.includes(badgeId)) return currentBadges;
      const badge = GAME_CONFIG.badges.find((b) => b.id === badgeId);
      if (badge) {
        setBadgeToast({ icon: badge.icon, title: badge.title, desc: badge.desc });
        playSound('badge');
        setTimeout(() => setBadgeToast(null), 4000);
      }
      return [...currentBadges, badgeId];
    },
    [playSound]
  );

  const handleStartAdventure = () => {
    const trimmedName = nameInput.trim();
    const trimmedClass = classInput.trim() || '8';
    if (!trimmedName) {
      setWelcomeError('Silakan isi nama siswa terlebih dahulu sebelum memulai.');
      return;
    }
    setWelcomeError('');
    playSound('click');
    setGameState((prev) => ({
      ...prev,
      playerName: trimmedName,
      playerClass: trimmedClass,
      screen: 'MAP',
    }));
    setGuideMessage(`Halo ${trimmedName}! Pilih zona yang sudah terbuka di Peta Petualangan.`);
    setGuideMood('happy');
  };

  const startLevel = (levelId: number) => {
    const level = GAME_CONFIG.levels.find((l) => l.id === levelId);
    if (!level) return;
    playSound('click');
    const queue = shuffleArray(level.questions);
    const firstQ = queue[0];
    setGameState((prev) => ({
      ...prev,
      screen: 'PLAYING',
      currentLevelId: levelId,
      levelStartScore: prev.score,
      lives: GAME_CONFIG.maxLives,
      activeQueue: queue,
      activeIndex: 0,
      questionStartTime: Date.now(),
      hintLevelUsed: 0,
      answeredCurrent: false,
      lastFeedback: null,
      sliderValue: firstQ?.type === 'slider_predict' && firstQ.sliderConfig ? firstQ.sliderConfig.initial : null,
    }));
    setGuideMessage(`Level ${level.id}: ${level.name}! ${level.introNote}`);
    setGuideMood('happy');
  };

  const submitAnswer = (isCorrect: boolean, studentAnswerText: string, correctAnswerText: string) => {
    if (gameState.answeredCurrent || !currentQuestion) return;
    const level = GAME_CONFIG.levels.find((l) => l.id === gameState.currentLevelId);
    if (!level) return;

    const elapsedSec = Math.floor((Date.now() - gameState.questionStartTime) / 1000);
    let nextStreak = gameState.streak;
    let nextMaxStreak = gameState.maxStreak;
    let nextScore = gameState.score;
    let nextLives = gameState.lives;
    let nextBadges = [...gameState.badges];
    let earnedPoints = 0;
    let speedBonus = 0;
    let multiplier = 1;

    if (isCorrect) {
      nextStreak += 1;
      if (nextStreak > nextMaxStreak) nextMaxStreak = nextStreak;
      multiplier = getStreakMultiplier(nextStreak);
      speedBonus = getSpeedBonus(elapsedSec, gameState.hintLevelUsed);
      earnedPoints = GAME_CONFIG.pointsBase * multiplier + speedBonus;
      nextScore += earnedPoints;

      if (nextStreak >= 5) nextBadges = triggerBadge('streak5', nextBadges);
      if (nextScore >= 350) nextBadges = triggerBadge('kilat', nextBadges);

      playSound('correct');
      setGuideMessage(
        `Tepat sekali! Kamu mendapat +${earnedPoints} poin${multiplier > 1 ? ` (Kombo x${multiplier}!)` : ''}.`
      );
      setGuideMood('cheer');
    } else {
      nextStreak = 0;
      nextLives = Math.max(0, nextLives - 1);
      playSound('wrong');
      setGuideMessage(
        nextLives > 0
          ? `Belum tepat, tidak apa-apa! Pelajari penjelasannya lalu lanjut (${nextLives} nyawa tersisa).`
          : 'Nyawa habis pada percobaan ini! Pelajari pembahasannya, lalu kita ulangi level dengan soal teracak.'
      );
      setGuideMood('oops');
    }

    const newRecord: AnswerRecord = {
      questionId: currentQuestion.id,
      levelId: level.id,
      tpCode: level.code,
      levelName: level.name,
      prompt: currentQuestion.prompt,
      isCorrect,
      studentAnswer: studentAnswerText,
      correctAnswer: correctAnswerText,
      explanation: currentQuestion.explanation,
    };

    setGameState((prev) => ({
      ...prev,
      score: nextScore,
      streak: nextStreak,
      maxStreak: nextMaxStreak,
      lives: nextLives,
      badges: nextBadges,
      answeredCurrent: true,
      history: [...prev.history.filter((h) => h.questionId !== currentQuestion.id), newRecord],
      lastFeedback: {
        isCorrect,
        earnedPoints,
        speedBonus,
        multiplier,
        studentAnswerText,
        correctAnswerText,
        explanation: currentQuestion.explanation,
      },
    }));
  };

  const finishLevel = (completedAllQuestions: boolean) => {
    const level = GAME_CONFIG.levels.find((l) => l.id === gameState.currentLevelId);
    if (!level) return;
    const qIds = level.questions.map((q) => q.id);
    const levelRecords = gameState.history.filter((h) => qIds.includes(h.questionId));
    const correctCount = levelRecords.filter((h) => h.isCorrect).length;
    const totalCount = level.questions.length;
    const percent = Math.round((correctCount / totalCount) * 100);
    const passed = completedAllQuestions && gameState.lives > 0 && percent >= GAME_CONFIG.passThresholdPercent;

    let stars = 0;
    let nextBadges = [...gameState.badges];
    let nextUnlocked = gameState.unlockedLevel;
    let nextResults = { ...gameState.levelResults };
    let nextScore = gameState.score;
    let nextStreak = gameState.streak;

    if (passed) {
      stars = percent === 100 ? 3 : percent >= 80 ? 2 : 1;
      const prev = nextResults[level.id];
      nextResults[level.id] = {
        stars: Math.max(stars, prev ? prev.stars : 0),
        correct: correctCount,
        total: totalCount,
        percent,
        passed: true,
      };
      if (level.id === 1) nextBadges = triggerBadge('pemula', nextBadges);
      if (gameState.lives === GAME_CONFIG.maxLives && correctCount === totalCount) {
        nextBadges = triggerBadge('sempurna', nextBadges);
      }
      if (level.id >= nextUnlocked && level.id < GAME_CONFIG.levels.length) {
        nextUnlocked = level.id + 1;
      }
      if (Object.keys(nextResults).length >= GAME_CONFIG.levels.length) {
        nextBadges = triggerBadge('tuntas', nextBadges);
      }
      playSound('levelup');
      launchConfetti();
      setGuideMessage(`Hebat! Level ${level.id} (${level.name}) tuntas dengan ${stars} bintang!`);
      setGuideMood('cheer');
    } else {
      nextScore = gameState.levelStartScore;
      nextStreak = 0;
      setGuideMessage('Jangan menyerah! Ayo ulangi level ini dengan soal yang diacak ulang.');
      setGuideMood('thinking');
    }

    const totalNewStars = Object.values(nextResults).reduce((s, r) => s + (r.stars || 0), 0);
    saveScoreToLeaderboard(gameState.playerName, gameState.playerClass, nextScore, totalNewStars);

    setGameState((prev) => ({
      ...prev,
      screen: 'LEVEL_SUMMARY',
      score: nextScore,
      streak: nextStreak,
      badges: nextBadges,
      unlockedLevel: nextUnlocked,
      levelResults: nextResults,
      lastLevelSummary: {
        level,
        correctCount,
        totalCount,
        percent,
        passed,
        stars,
        outOfLives: !completedAllQuestions || prev.lives <= 0,
      },
    }));
  };

  const handleNextQuestion = () => {
    playSound('click');
    if (gameState.lives <= 0) {
      finishLevel(false);
      return;
    }
    if (gameState.activeIndex + 1 < gameState.activeQueue.length) {
      const nextIdx = gameState.activeIndex + 1;
      const nextQ = gameState.activeQueue[nextIdx];
      setGameState((prev) => ({
        ...prev,
        activeIndex: nextIdx,
        questionStartTime: Date.now(),
        hintLevelUsed: 0,
        answeredCurrent: false,
        lastFeedback: null,
        sliderValue: nextQ?.type === 'slider_predict' && nextQ.sliderConfig ? nextQ.sliderConfig.initial : null,
      }));
      setGuideMessage('Ayo lanjut ke tantangan berikutnya!');
      setGuideMood('happy');
    } else {
      finishLevel(true);
    }
  };

  const assignPair = (leftId: string, slotIdx: number) => {
    setMatchAssignments((prev) => {
      const updated: Record<number, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v !== leftId) updated[Number(k)] = v;
      }
      updated[slotIdx] = leftId;
      return updated;
    });
    setMatchSelectionLeft(null);
    setMatchWarn(false);
    playSound('click');
  };

  const conceptStats = useMemo(
    () =>
      GAME_CONFIG.levels.map((level) => {
        const records = gameState.history.filter((h) => h.levelId === level.id);
        const correct = records.filter((r) => r.isCorrect).length;
        const wrong = records.filter((r) => !r.isCorrect).length;
        const total = records.length;
        const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
        const needsReview = total === 0 || accuracy < 80;
        return { level, correct, wrong, total, accuracy, needsReview };
      }),
    [gameState.history]
  );

  const downloadReportPDF = async () => {
    playSound('click');
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const margin = 15;
    const maxWidth = 180;
    let y = 18;

    const checkPage = (needed = 12) => {
      if (y + needed > 280) {
        doc.addPage();
        y = 18;
      }
    };

    const writeWrapped = (text: string, fontSize = 10, isBold = false, gap = 5) => {
      doc.setFont('helvetica', isBold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(String(text), maxWidth) as string[];
      lines.forEach((line) => {
        checkPage(7);
        doc.text(line, margin, y);
        y += gap;
      });
    };

    writeWrapped(`LAPORAN HASIL BELAJAR INTERAKTIF - ${GAME_CONFIG.schoolName.toUpperCase()}`, 13, true, 6);
    writeWrapped(`Topik: ${GAME_CONFIG.topic} (${GAME_CONFIG.subject})`, 10.5, true, 6);
    doc.setDrawColor(30, 41, 59);
    doc.line(margin, y - 2, margin + maxWidth, y - 2);
    y += 3;

    const todayStr = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    writeWrapped(`Nama Siswa : ${gameState.playerName} (Kelas ${gameState.playerClass})`, 10.5, false, 5.5);
    writeWrapped(`Tanggal    : ${todayStr}`, 10.5, false, 5.5);
    writeWrapped(
      `Skor Total : ${gameState.score} poin   |   Total Bintang: ${totalStars}/12   |   Streak Maks: ${gameState.maxStreak}x`,
      10.5,
      true,
      6
    );

    const earnedBadgeNames = gameState.badges
      .map((id) => GAME_CONFIG.badges.find((b) => b.id === id)?.title)
      .filter(Boolean);
    writeWrapped(
      `Lencana Diraih: ${earnedBadgeNames.length ? earnedBadgeNames.join(', ') : 'Belum ada lencana'}`,
      10,
      false,
      7
    );

    writeWrapped('RINGKASAN HASIL PER LEVEL & KONSEP:', 11, true, 6);
    conceptStats.forEach((c) => {
      const res = gameState.levelResults[c.level.id];
      const stars = res ? res.stars : 0;
      const statusTxt = c.total === 0 ? 'Belum dikerjakan' : c.needsReview ? 'Perlu diulang' : 'Tuntas baik';
      writeWrapped(
        `- Level ${c.level.id} (${c.level.code} - ${c.level.name}): Benar ${c.correct}, Salah ${c.wrong}, Bintang ${stars}/3 [${statusTxt}]`,
        9.8,
        false,
        5.2
      );
    });

    const reviewList = conceptStats.filter((c) => c.needsReview);
    y += 2;
    writeWrapped(
      'Konsep yang Perlu Diulang: ' +
        (reviewList.length
          ? reviewList.map((r) => `${r.level.code} (${r.level.subtitle})`).join('; ')
          : 'Tidak ada, semua konsep sudah dikuasai dengan baik!'),
      10,
      true,
      6
    );

    y += 3;
    const wrongAnswers = gameState.history.filter((h) => !h.isCorrect);
    writeWrapped(`DAFTAR SOAL YANG SALAH & PEMBAHASAN (${wrongAnswers.length} soal):`, 11, true, 6);
    if (wrongAnswers.length === 0) {
      writeWrapped('Hebat! Tidak ada jawaban yang salah pada sesi ini.', 10, false, 6);
    } else {
      wrongAnswers.forEach((w, idx) => {
        checkPage(24);
        writeWrapped(`${idx + 1}. [${w.tpCode} - ${w.levelName}] ${w.prompt}`, 9.8, true, 4.8);
        writeWrapped(`   Jawaban Siswa : ${w.studentAnswer}`, 9.5, false, 4.5);
        writeWrapped(`   Kunci Benar   : ${w.correctAnswer}`, 9.5, false, 4.5);
        writeWrapped(`   Pembahasan    : ${w.explanation}`, 9.5, false, 5.5);
        y += 1.5;
      });
    }

    const safeStudent = (gameState.playerName || 'Siswa').trim().replace(/[^a-zA-Z0-9]+/g, '_');
    doc.save(`Hasil_${GAME_CONFIG.pdfTopicSlug}_${safeStudent}.pdf`);
  };

  const confirmRestart = () => {
    playSound('click');
    setShowRestartModal(false);
    setGameState(createDefaultState());
    setNameInput('');
    setClassInput('8A');
    setGuideMessage('Petualangan baru siap dimulai! Silakan isi namamu terlebih dahulu.');
    setGuideMood('happy');
  };

  const multiplier = getStreakMultiplier(gameState.streak);
  const completedCount = Object.values(gameState.levelResults).filter((r) => r.passed).length;
  const wrongAnswers = gameState.history.filter((h) => !h.isCorrect);
  const reviewList = conceptStats.filter((c) => c.needsReview);

  return (
    <div className="min-h-screen relative">
      <canvas ref={confettiCanvasRef} className="fixed inset-0 pointer-events-none z-50" aria-hidden="true" />
      <audio ref={bgmRef} src={GAME_CONFIG.backsoundUrl} loop preload="auto" />

      <div className="max-w-[1080px] mx-auto px-4 pt-3 pb-10">
        {/* HUD Atas */}
        <header className="sticky top-2 z-40 flex flex-wrap items-center justify-between gap-2.5 bg-white border-[3px] border-slate-800 rounded-[14px] shadow-[0_4px_0_#1e293b] px-3.5 py-2.5 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {(gameState.screen === 'PLAYING' || gameState.screen === 'LEVEL_SUMMARY') && (
              <button
                type="button"
                className="btn-3d btn-sm"
                onClick={() => {
                  playSound('click');
                  setGameState((prev) => ({ ...prev, screen: 'MAP' }));
                  setGuideMessage('Kamu kembali ke Peta Petualangan. Pilih zona mana yang ingin ditaklukkan!');
                  setGuideMood('happy');
                }}
              >
                ← Peta
              </button>
            )}
            <div className="min-w-0">
              <div className="pixel-title text-sm sm:text-base text-slate-900 whitespace-nowrap truncate">
                PETUALANGAN GELOMBANG
              </div>
              <div className="hidden md:block text-xs text-slate-600 font-semibold">
                {GAME_CONFIG.schoolName} · {GAME_CONFIG.subject}
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-3 text-sm font-bold" aria-live="polite">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              🎒 <span>{gameState.playerName || 'Penjelajah'}</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              ❤️ <span className="mono-num">{gameState.lives}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap ${
                multiplier >= 2 ? 'bg-amber-100 border-2 border-amber-600 rounded-lg px-2 py-0.5 text-amber-800' : ''
              }`}
            >
              🔥{' '}
              <span className="mono-num">
                x{multiplier}
                {gameState.streak > 0 ? ` (${gameState.streak})` : ''}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              ⭐ <span className="mono-num">{gameState.score}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              className="btn-3d btn-sm"
              aria-pressed={isMusicEnabled && !isMuted}
              onClick={() => {
                setIsMusicEnabled((prev) => {
                  const next = !prev;
                  if (next && isMuted) setIsMuted(false);
                  return next;
                });
                playSound('click');
              }}
            >
              {isMusicEnabled && !isMuted ? '🎵 Musik' : '🎵 Jeda'}
            </button>
            <button
              type="button"
              className="btn-3d btn-sm"
              aria-pressed={isMuted}
              onClick={() => {
                setIsMuted((prev) => {
                  const next = !prev;
                  if (!next) setTimeout(() => playSound('click'), 10);
                  return next;
                });
              }}
            >
              {isMuted ? '🔇 Bisukan' : '🔊 Suara'}
            </button>
            {gameState.screen !== 'WELCOME' && (
              <button type="button" className="btn-3d btn-sm" onClick={() => setShowRestartModal(true)}>
                ↺ Ulang
              </button>
            )}
            <a
              href="/simulasi-getaran-gelombang.html"
              download="Simulasi_Getaran_Gelombang_SMPN10Jember.html"
              className="btn-3d btn-sm btn-azure"
              title="Unduh file HTML mandiri untuk dibagikan offline"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">HTML</span>
            </a>
          </div>
        </header>

        {/* Pemandu Sains Umoy Soesy */}
        <section
          className="flex items-center gap-3.5 bg-amber-50 border-[3px] border-slate-800 rounded-[14px] shadow-[0_4px_0_#1e293b] px-4 py-3 mb-4"
          aria-label={`Pemandu Petualangan ${GAME_CONFIG.guideName}`}
        >
          <div
            className={`w-[72px] h-[72px] shrink-0 rounded-xl border-[3px] shadow-[0_3px_0_#1e293b] overflow-hidden bg-amber-100 guide-avatar-bob ${
              guideMood === 'cheer'
                ? 'border-green-700'
                : guideMood === 'oops'
                ? 'border-red-600'
                : 'border-slate-800'
            }`}
          >
            {!photoError ? (
              <img
                src={GAME_CONFIG.guidePhoto}
                alt={`${GAME_CONFIG.guideName} - Pemandu Sains`}
                referrerPolicy="no-referrer"
                onError={() => setPhotoError(true)}
                className="w-full h-full object-cover object-[50%_22%] block"
              />
            ) : (
              <svg viewBox="0 0 64 64" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                <rect width="64" height="64" fill="#fef3c7" />
                <circle cx="32" cy="26" r="12" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
                <path d="M16 56 Q32 40 48 56" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
              </svg>
            )}
          </div>
          <div>
            <div className="pixel-title text-xs text-amber-700 mb-0.5">
              {GAME_CONFIG.guideName.toUpperCase()} · PEMANDU SAINS
            </div>
            <p className="m-0 text-[0.95rem] font-semibold text-slate-900">{guideMessage}</p>
          </div>
        </section>

        {/* Konten Utama */}
        <main>
          {gameState.screen === 'WELCOME' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-5 items-start">
              <div className="card-3d">
                <div className="text-xs font-bold text-sky-700 mb-1.5">
                  {GAME_CONFIG.schoolName} · {GAME_CONFIG.subject}
                </div>
                <h1 className="pixel-title text-xl sm:text-2xl mb-2.5 text-slate-900">
                  Petualangan Getaran, Gelombang &amp; Cahaya
                </h1>
                <p className="text-slate-600 mb-4">
                  Jelajahi 4 zona alam interaktif sambil bereksperimen dengan simulasi bandul, gelombang tali,
                  pembiasan air, dan alat optik. Jawab tantangan untuk membuka bintang dan lencana ilmuwan!
                </p>

                <div className="card-3d-soft mb-4">
                  <div className="mb-3.5">
                    <label className="block font-bold text-sm mb-1.5" htmlFor="input-player-name">
                      Nama Lengkap Siswa
                    </label>
                    <input
                      id="input-player-name"
                      type="text"
                      maxLength={40}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleStartAdventure();
                      }}
                      placeholder="Contoh: Rina Putri Lestari"
                      className="w-full min-h-[48px] px-3.5 py-2.5 font-semibold bg-white border-[3px] border-slate-800 rounded-[10px]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-sm mb-1.5" htmlFor="input-player-class">
                      Kelas
                    </label>
                    <input
                      id="input-player-class"
                      type="text"
                      maxLength={12}
                      value={classInput}
                      onChange={(e) => setClassInput(e.target.value)}
                      placeholder="Contoh: 8A"
                      className="w-full min-h-[48px] px-3.5 py-2.5 font-semibold bg-white border-[3px] border-slate-800 rounded-[10px]"
                    />
                  </div>
                  {welcomeError && <p className="text-red-600 font-bold text-sm mt-2 mb-0">{welcomeError}</p>}
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={handleStartAdventure} className="btn-3d btn-primary">
                    ▶{' '}
                    {gameState.playerName && (gameState.score > 0 || Object.keys(gameState.levelResults).length > 0)
                      ? 'Lanjutkan Petualangan'
                      : 'Mulai Petualangan'}
                  </button>
                  {gameState.playerName && (gameState.score > 0 || Object.keys(gameState.levelResults).length > 0) && (
                    <button type="button" onClick={() => setShowRestartModal(true)} className="btn-3d">
                      Mulai Baru
                    </button>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t-2 border-dashed border-slate-300 text-xs text-slate-600">
                  Aturan Main: Benar = +10 poin dasar (+ bonus kecepatan &amp; kombo beruntun) · Salah = 0 (tidak
                  minus, 3 nyawa per level) · Ambang lulus level: {GAME_CONFIG.passThresholdPercent}%.
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="card-3d">
                  <h2 className="pixel-title text-base mb-2.5">4 Zona Misi Belajar</h2>
                  <ul className="m-0 pl-5 grid gap-2 text-sm">
                    {GAME_CONFIG.levels.map((l) => (
                      <li key={l.id}>
                        <strong>{l.name}</strong> ({l.code}) — {l.subtitle}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="card-3d">
                  <h2 className="pixel-title text-base mb-2.5">Papan Skor Lokal (Top 5)</h2>
                  {leaderboard.length === 0 ? (
                    <p className="m-0 text-sm text-slate-600">
                      Belum ada catatan skor di perangkat ini. Jadilah penjelajah pertama!
                    </p>
                  ) : (
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="border-b-2 border-slate-200 text-left text-slate-500 text-xs">
                          <th className="py-2 px-2">#</th>
                          <th className="py-2 px-2">Nama</th>
                          <th className="py-2 px-2">Kelas</th>
                          <th className="py-2 px-2">Skor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((row, idx) => (
                          <tr key={`${row.name}-${idx}`} className="border-b border-slate-200">
                            <td className="py-2 px-2 mono-num font-bold">{idx + 1}</td>
                            <td className="py-2 px-2">{row.name}</td>
                            <td className="py-2 px-2">{row.kelas}</td>
                            <td className="py-2 px-2 mono-num font-bold">{row.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {gameState.screen === 'MAP' && (
            <div>
              <div className="card-3d mb-4">
                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <h1 className="pixel-title text-lg sm:text-xl mb-1">Peta Petualangan Sains</h1>
                    <div className="text-sm text-slate-600 font-semibold">
                      Progres Tuntas:{' '}
                      <span className="mono-num">
                        {completedCount}/{GAME_CONFIG.levels.length}
                      </span>{' '}
                      Level · Total Bintang: <span className="mono-num">{totalStars}/12</span> ⭐
                    </div>
                  </div>
                  {completedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        saveScoreToLeaderboard(gameState.playerName, gameState.playerClass, gameState.score, totalStars);
                        setGameState((prev) => ({ ...prev, screen: 'FINAL_REPORT' }));
                      }}
                      className={`btn-3d ${completedCount >= GAME_CONFIG.levels.length ? 'btn-primary' : 'btn-azure'}`}
                    >
                      📊 Lihat Laporan &amp; Unduh PDF
                    </button>
                  )}
                </div>
                <div className="w-full h-4 bg-slate-200 border-2 border-slate-800 rounded-lg overflow-hidden mt-3">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-sky-500 transition-all duration-300"
                    style={{ width: `${(completedCount / GAME_CONFIG.levels.length) * 100}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                {GAME_CONFIG.levels.map((level) => {
                  const isUnlocked = level.id <= gameState.unlockedLevel;
                  const res = gameState.levelResults[level.id];
                  const stars = res ? res.stars : 0;
                  const starsDisplay = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);

                  return (
                    <article
                      key={level.id}
                      className={`border-[3px] border-slate-800 rounded-[14px] shadow-[0_6px_0_#1e293b] p-4 flex flex-col justify-between gap-3 ${
                        isUnlocked ? 'bg-white' : 'bg-slate-100 opacity-80'
                      }`}
                    >
                      <div className="border-2 border-slate-800 rounded-lg overflow-hidden h-[88px] bg-sky-100">
                        <BiomeBanner biome={level.biome} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-500">
                          {level.code} · {level.questions.length} Tantangan
                        </div>
                        <h2 className="pixel-title text-base my-1">
                          Level {level.id}: {level.name}
                        </h2>
                        <p className="m-0 text-sm text-slate-600">{level.learningGoal}</p>
                      </div>
                      <div className="flex justify-between items-center gap-2 pt-2 border-t-2 border-slate-200">
                        <div className="text-lg tracking-widest" aria-label={`${stars} dari 3 bintang`}>
                          {starsDisplay}
                        </div>
                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => startLevel(level.id)}
                            className={`btn-3d btn-sm ${res ? 'btn-azure' : 'btn-primary'}`}
                          >
                            {res ? 'Main Ulang' : 'Jelajahi →'}
                          </button>
                        ) : (
                          <span className="text-xs font-extrabold text-slate-500">
                            🔒 Selesaikan Level {level.id - 1}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="card-3d">
                <h2 className="pixel-title text-base mb-3">Koleksi Lencana Penjelajah</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {GAME_CONFIG.badges.map((b) => {
                    const earned = gameState.badges.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`border-2 border-slate-800 rounded-[10px] p-3 text-center ${
                          earned ? 'bg-amber-50 shadow-[0_3px_0_#1e293b]' : 'bg-slate-100 opacity-55'
                        }`}
                      >
                        <div className="text-2xl">{b.icon}</div>
                        <div className="font-extrabold text-sm my-1">{b.title}</div>
                        <div className="text-xs text-slate-600">{b.desc}</div>
                        <div
                          className={`text-xs font-extrabold mt-1.5 ${
                            earned ? 'text-green-700' : 'text-slate-500'
                          }`}
                        >
                          {earned ? '✓ Diraih' : 'Belum Diraih'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {gameState.screen === 'PLAYING' && currentQuestion && (
            <div className="card-3d">
              {(() => {
                const level = GAME_CONFIG.levels.find((l) => l.id === gameState.currentLevelId)!;
                const pct =
                  ((gameState.activeIndex + (gameState.answeredCurrent ? 1 : 0)) / gameState.activeQueue.length) *
                  100;
                const typeLabelMap: Record<Question['type'], string> = {
                  choice: 'Pilihan Ganda',
                  true_false: 'Benar / Salah',
                  drag_match: 'Seret-Lepas / Ketuk Pasangkan',
                  numeric_input: 'Isian Angka',
                  slider_predict: 'Simulasi & Prediksi',
                };

                return (
                  <>
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
                      <div className="text-xs sm:text-sm font-bold text-slate-600">
                        Level {level.id}: {level.name} · {typeLabelMap[currentQuestion.type]} · Level Kognitif:{' '}
                        {currentQuestion.cognitive}
                      </div>
                      <div className="mono-num font-extrabold text-sm">
                        Tantangan {gameState.activeIndex + 1} / {gameState.activeQueue.length}
                      </div>
                    </div>

                    <div className="w-full h-4 bg-slate-200 border-2 border-slate-800 rounded-lg overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-500 to-sky-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="bg-sky-50 border-[3px] border-slate-800 rounded-[10px] p-3.5 my-3.5">
                      <div className="flex justify-center items-center">
                        <QuestionVisual question={currentQuestion} sliderValue={gameState.sliderValue} />
                      </div>
                      {currentQuestion.type === 'slider_predict' && currentQuestion.sliderConfig && (
                        <div className="bg-white border-2 border-slate-800 rounded-[10px] p-3 mt-2.5">
                          <div className="flex justify-between items-center gap-2 mb-1.5">
                            <label htmlFor="sim-slider" className="font-extrabold text-sm">
                              {currentQuestion.sliderConfig.label}
                            </label>
                            <span className="mono-num font-extrabold text-sky-700">
                              {gameState.sliderValue ?? currentQuestion.sliderConfig.initial}{' '}
                              {currentQuestion.sliderConfig.unit}
                            </span>
                          </div>
                          <input
                            id="sim-slider"
                            type="range"
                            min={currentQuestion.sliderConfig.min}
                            max={currentQuestion.sliderConfig.max}
                            step={currentQuestion.sliderConfig.step}
                            value={gameState.sliderValue ?? currentQuestion.sliderConfig.initial}
                            disabled={gameState.answeredCurrent}
                            onChange={(e) =>
                              setGameState((prev) => ({ ...prev, sliderValue: Number(e.target.value) }))
                            }
                            className="w-full accent-sky-600 cursor-pointer"
                          />
                          <div className="flex justify-between text-xs text-slate-600 font-bold mt-1">
                            <span>
                              {currentQuestion.sliderConfig.min} {currentQuestion.sliderConfig.unit}
                            </span>
                            <span>
                              Target pengamatan: {currentQuestion.sliderConfig.targetValue}{' '}
                              {currentQuestion.sliderConfig.unit}
                            </span>
                            <span>
                              {currentQuestion.sliderConfig.max} {currentQuestion.sliderConfig.unit}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <h2 className="text-lg font-extrabold leading-snug my-2">{currentQuestion.prompt}</h2>

                    {/* Mekanik Pilihan Ganda / Slider Predict */}
                    {(currentQuestion.type === 'choice' || currentQuestion.type === 'slider_predict') &&
                      currentQuestion.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
                          {currentQuestion.options.map((opt, idx) => {
                            const letters = ['A', 'B', 'C', 'D'];
                            let extraCls = 'bg-white';
                            if (gameState.answeredCurrent) {
                              if (idx === currentQuestion.answerIndex) {
                                extraCls = 'bg-green-100 border-green-700 shadow-[0_4px_0_#15803d]';
                              } else if (gameState.lastFeedback?.studentAnswerText === opt) {
                                extraCls = 'bg-red-100 border-red-700 shadow-[0_4px_0_#b91c1c]';
                              }
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={gameState.answeredCurrent}
                                onClick={() =>
                                  submitAnswer(
                                    idx === currentQuestion.answerIndex,
                                    opt,
                                    currentQuestion.options![currentQuestion.answerIndex!]
                                  )
                                }
                                className={`flex items-center gap-3 w-full min-h-[54px] px-3.5 py-3 text-left font-bold text-[0.95rem] border-[3px] border-slate-800 rounded-[10px] shadow-[0_4px_0_#1e293b] cursor-pointer hover:bg-sky-50 disabled:cursor-default ${extraCls}`}
                              >
                                <span className="w-7 h-7 shrink-0 inline-flex items-center justify-center pixel-title text-xs bg-slate-100 border-2 border-slate-800 rounded-md">
                                  {letters[idx]}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                    {/* Mekanik Benar / Salah */}
                    {currentQuestion.type === 'true_false' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
                        {[
                          { val: true, label: 'BENAR', key: 'B' },
                          { val: false, label: 'SALAH', key: 'S' },
                        ].map((it) => {
                          let extraCls = 'bg-white';
                          if (gameState.answeredCurrent) {
                            if (it.val === currentQuestion.answerBool) {
                              extraCls = 'bg-green-100 border-green-700 shadow-[0_4px_0_#15803d]';
                            } else if (gameState.lastFeedback?.studentAnswerText === it.label) {
                              extraCls = 'bg-red-100 border-red-700 shadow-[0_4px_0_#b91c1c]';
                            }
                          }
                          return (
                            <button
                              key={it.key}
                              type="button"
                              disabled={gameState.answeredCurrent}
                              onClick={() =>
                                submitAnswer(
                                  it.val === currentQuestion.answerBool,
                                  it.label,
                                  currentQuestion.answerBool ? 'BENAR' : 'SALAH'
                                )
                              }
                              className={`flex items-center gap-3 w-full min-h-[54px] px-3.5 py-3 text-left font-bold text-[0.95rem] border-[3px] border-slate-800 rounded-[10px] shadow-[0_4px_0_#1e293b] cursor-pointer hover:bg-sky-50 disabled:cursor-default ${extraCls}`}
                            >
                              <span className="w-7 h-7 shrink-0 inline-flex items-center justify-center pixel-title text-xs bg-slate-100 border-2 border-slate-800 rounded-md">
                                {it.key}
                              </span>
                              <span>{it.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Mekanik Isian Angka */}
                    {currentQuestion.type === 'numeric_input' && (
                      <div className="card-3d-soft mt-3">
                        <label htmlFor="numeric-answer" className="block font-bold text-sm mb-1.5">
                          Masukkan Jawaban Angka ({currentQuestion.unit})
                        </label>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <input
                            id="numeric-answer"
                            type="text"
                            inputMode="decimal"
                            disabled={gameState.answeredCurrent}
                            value={numericValue}
                            onChange={(e) => {
                              setNumericValue(e.target.value);
                              setNumericWarn('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !gameState.answeredCurrent) {
                                const raw = numericValue.trim().toLowerCase();
                                if (!raw) {
                                  setNumericWarn('Ketikkan angka jawabanmu terlebih dahulu.');
                                  return;
                                }
                                const normalized = raw.replace(',', '.').replace(/\s+/g, '');
                                const ok = (currentQuestion.acceptedAnswers || []).some(
                                  (a) => a.toLowerCase().replace(',', '.').replace(/\s+/g, '') === normalized
                                );
                                submitAnswer(
                                  ok,
                                  `${numericValue.trim()} ${currentQuestion.unit || ''}`,
                                  `${currentQuestion.acceptedAnswers?.[0] || ''} ${currentQuestion.unit || ''}`
                                );
                              }
                            }}
                            placeholder="Ketik angka..."
                            className="max-w-[220px] min-h-[48px] px-3.5 py-2 font-semibold bg-white border-[3px] border-slate-800 rounded-[10px]"
                          />
                          <span className="mono-num font-extrabold">{currentQuestion.unit}</span>
                          {!gameState.answeredCurrent && (
                            <button
                              type="button"
                              onClick={() => {
                                const raw = numericValue.trim().toLowerCase();
                                if (!raw) {
                                  setNumericWarn('Ketikkan angka jawabanmu terlebih dahulu.');
                                  return;
                                }
                                const normalized = raw.replace(',', '.').replace(/\s+/g, '');
                                const ok = (currentQuestion.acceptedAnswers || []).some(
                                  (a) => a.toLowerCase().replace(',', '.').replace(/\s+/g, '') === normalized
                                );
                                submitAnswer(
                                  ok,
                                  `${numericValue.trim()} ${currentQuestion.unit || ''}`,
                                  `${currentQuestion.acceptedAnswers?.[0] || ''} ${currentQuestion.unit || ''}`
                                );
                              }}
                              className="btn-3d btn-primary"
                            >
                              Periksa Jawaban
                            </button>
                          )}
                        </div>
                        {numericWarn && <p className="text-red-600 font-bold text-sm mt-2 mb-0">{numericWarn}</p>}
                      </div>
                    )}

                    {/* Mekanik Seret-Lepas / Ketuk Pasangkan */}
                    {currentQuestion.type === 'drag_match' && (
                      <div className="mt-2">
                        <p className="text-sm text-slate-600 font-semibold mb-2">
                          Cara bermain: <strong>Seret kartu kiri ke kotak kanan</strong>, atau{' '}
                          <strong>ketuk kartu kiri lalu ketuk kotak pasangannya</strong> (nyaman untuk layar sentuh &amp;
                          keyboard).
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <div className="text-xs font-extrabold text-slate-500 mb-2">1. Konsep / Besaran</div>
                            {shuffledLeft.map((item) => {
                              const isSelected = matchSelectionLeft === item.id;
                              const isPaired = Object.values(matchAssignments).includes(item.id);
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  draggable={!gameState.answeredCurrent}
                                  disabled={gameState.answeredCurrent}
                                  onClick={() => {
                                    playSound('click');
                                    setMatchSelectionLeft((prev) => (prev === item.id ? null : item.id));
                                  }}
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData('text/plain', item.id);
                                    setMatchSelectionLeft(item.id);
                                  }}
                                  className={`w-full min-h-[52px] px-3 py-2.5 mb-2 text-left font-bold text-sm border-[3px] rounded-[10px] shadow-[0_3px_0_#1e293b] flex items-center justify-between gap-2 cursor-pointer ${
                                    isSelected
                                      ? 'bg-amber-100 border-amber-600'
                                      : isPaired
                                      ? 'bg-sky-100 border-sky-700'
                                      : 'bg-white border-slate-800'
                                  }`}
                                >
                                  <span>{item.text}</span>
                                  <span className="text-xs text-slate-500 shrink-0">
                                    {isSelected ? 'Terpilih' : isPaired ? '✓ Dipasang' : '⠿'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div>
                            <div className="text-xs font-extrabold text-slate-500 mb-2">
                              2. Pasangan Makna / Penerapan
                            </div>
                            {shuffledRight.map((slot, idx) => {
                              const assignedId = matchAssignments[idx];
                              const assignedObj = shuffledLeft.find((l) => l.id === assignedId);
                              let slotStyle = 'bg-slate-50 border-dashed border-slate-500';
                              if (dragOverSlot === idx) {
                                slotStyle = 'bg-amber-100 border-solid border-amber-600';
                              } else if (gameState.answeredCurrent) {
                                slotStyle =
                                  assignedId === slot.id
                                    ? 'bg-green-100 border-solid border-green-700'
                                    : 'bg-red-100 border-solid border-red-700';
                              } else if (assignedObj) {
                                slotStyle = 'bg-white border-solid border-slate-800';
                              }

                              const activateSlot = () => {
                                if (gameState.answeredCurrent) return;
                                if (matchSelectionLeft) {
                                  assignPair(matchSelectionLeft, idx);
                                } else if (matchAssignments[idx]) {
                                  setMatchAssignments((prev) => {
                                    const next = { ...prev };
                                    delete next[idx];
                                    return next;
                                  });
                                  playSound('click');
                                }
                              };

                              return (
                                <div
                                  key={slot.id}
                                  role="button"
                                  tabIndex={gameState.answeredCurrent ? -1 : 0}
                                  onClick={activateSlot}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      activateSlot();
                                    }
                                  }}
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOverSlot(idx);
                                  }}
                                  onDragLeave={() => setDragOverSlot(null)}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    setDragOverSlot(null);
                                    const droppedId = e.dataTransfer.getData('text/plain') || matchSelectionLeft;
                                    if (droppedId) assignPair(droppedId, idx);
                                  }}
                                  className={`w-full min-h-[58px] px-3 py-2.5 mb-2 border-[3px] rounded-[10px] cursor-pointer flex flex-col gap-1 ${slotStyle}`}
                                >
                                  <div className="font-bold text-sm">{slot.text}</div>
                                  <div className={`text-xs font-extrabold ${assignedObj ? 'text-sky-700' : 'text-slate-500'}`}>
                                    {assignedObj
                                      ? `↳ Dipasangkan dengan: ${assignedObj.text} (ketuk untuk lepas)`
                                      : '↳ Letakkan / ketuk pasangan di sini'}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {!gameState.answeredCurrent && (
                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (Object.keys(matchAssignments).length < shuffledRight.length) {
                                  setMatchWarn(true);
                                  return;
                                }
                                const allCorrect = shuffledRight.every((slot, idx) => matchAssignments[idx] === slot.id);
                                const studentSummary = shuffledRight
                                  .map((slot, idx) => {
                                    const chosen = (currentQuestion.pairs || []).find(
                                      (p) => p.id === matchAssignments[idx]
                                    );
                                    return `${chosen ? chosen.left : '-'} → ${slot.text}`;
                                  })
                                  .join('; ');
                                const correctSummary = (currentQuestion.pairs || [])
                                  .map((p) => `${p.left} → ${p.right}`)
                                  .join('; ');
                                submitAnswer(allCorrect, studentSummary, correctSummary);
                              }}
                              className="btn-3d btn-primary"
                            >
                              Periksa Semua Pasangan
                            </button>
                            {matchWarn && (
                              <span className="text-red-600 font-bold text-sm">
                                Lengkapi keempat pasangan terlebih dahulu.
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Petunjuk Bertingkat */}
                    {!gameState.answeredCurrent && (
                      <div className="mt-3.5 pt-3 border-t-2 border-dashed border-slate-200">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={gameState.hintLevelUsed >= 2}
                            onClick={() => {
                              playSound('click');
                              setGameState((prev) => ({
                                ...prev,
                                hintLevelUsed: Math.min(2, prev.hintLevelUsed + 1),
                              }));
                            }}
                            className="btn-3d btn-amber btn-sm"
                          >
                            💡{' '}
                            {gameState.hintLevelUsed === 0
                              ? 'Petunjuk 1'
                              : gameState.hintLevelUsed === 1
                              ? 'Petunjuk 2'
                              : 'Semua Petunjuk Terbuka'}
                          </button>
                          <span className="text-xs text-slate-600 font-semibold">
                            {gameState.hintLevelUsed === 0
                              ? 'Petunjuk mengurangi bonus kecepatan, poin dasar +10 tetap utuh.'
                              : gameState.hintLevelUsed === 1
                              ? 'Bonus kecepatan maks +2 (poin dasar +10 tetap utuh).'
                              : 'Bonus kecepatan 0 (poin dasar +10 tetap utuh).'}
                          </span>
                        </div>
                        {gameState.hintLevelUsed >= 1 && (
                          <div className="mt-2.5 p-3 bg-amber-100 border-2 border-amber-600 rounded-[10px] text-sm font-semibold">
                            <strong>Petunjuk 1:</strong> {currentQuestion.hints[0]}
                          </div>
                        )}
                        {gameState.hintLevelUsed >= 2 && (
                          <div className="mt-2 p-3 bg-amber-100 border-2 border-amber-600 rounded-[10px] text-sm font-semibold">
                            <strong>Petunjuk 2:</strong> {currentQuestion.hints[1]}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Umpan Balik Jawaban */}
                    {gameState.answeredCurrent && gameState.lastFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mt-4 p-4 border-[3px] rounded-[10px] shadow-[0_4px_0_#1e293b] ${
                          gameState.lastFeedback.isCorrect
                            ? 'bg-green-100 border-green-700'
                            : 'bg-red-100 border-red-700'
                        }`}
                      >
                        <div className="flex flex-wrap justify-between items-center gap-2 mb-1.5">
                          <strong className="text-base">
                            {gameState.lastFeedback.isCorrect ? '✓ Jawaban Benar!' : '✗ Belum Tepat'}
                          </strong>
                          <span className="mono-num font-extrabold">
                            {gameState.lastFeedback.isCorrect
                              ? `+${gameState.lastFeedback.earnedPoints} poin`
                              : '+0 poin · Nyawa berkurang 1'}
                          </span>
                        </div>
                        {!gameState.lastFeedback.isCorrect && (
                          <p className="m-0 mb-1.5 text-sm">
                            <strong>Jawaban benar:</strong> {gameState.lastFeedback.correctAnswerText}
                          </p>
                        )}
                        <p className="m-0 mb-3 text-sm">
                          <strong>Pembahasan:</strong> {gameState.lastFeedback.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className={`btn-3d ${gameState.lastFeedback.isCorrect ? 'btn-primary' : 'btn-azure'}`}
                        >
                          {gameState.lives <= 0
                            ? 'Lihat Hasil & Ulangi Level →'
                            : gameState.activeIndex + 1 >= gameState.activeQueue.length
                            ? 'Lihat Hasil Level →'
                            : 'Tantangan Berikutnya →'}
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {gameState.screen === 'LEVEL_SUMMARY' && gameState.lastLevelSummary && (
            <div className="card-3d max-w-[660px] mx-auto text-center">
              <div className="text-4xl mb-2">
                {gameState.lastLevelSummary.passed
                  ? '⭐'.repeat(gameState.lastLevelSummary.stars) + '☆'.repeat(3 - gameState.lastLevelSummary.stars)
                  : '🧭'}
              </div>
              <h1 className="pixel-title text-xl mb-2">
                {gameState.lastLevelSummary.passed
                  ? `Level ${gameState.lastLevelSummary.level.id} Tuntas!`
                  : gameState.lastLevelSummary.outOfLives
                  ? 'Nyawa Habis — Ayo Coba Lagi!'
                  : 'Belum Mencapai Ambang Lulus'}
              </h1>
              <p className="text-slate-600 font-semibold mb-4">
                Zona: <strong>{gameState.lastLevelSummary.level.name}</strong> ({gameState.lastLevelSummary.level.code})
              </p>

              <div className="card-3d-soft grid grid-cols-3 gap-2.5 mb-4">
                <div>
                  <div className="text-xs text-slate-500 font-bold">Jawaban Benar</div>
                  <div className="mono-num text-xl font-extrabold">
                    {gameState.lastLevelSummary.correctCount} / {gameState.lastLevelSummary.totalCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-bold">Ketuntasan</div>
                  <div className="mono-num text-xl font-extrabold">{gameState.lastLevelSummary.percent}%</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-bold">Skor Saat Ini</div>
                  <div className="mono-num text-xl font-extrabold">{gameState.score}</div>
                </div>
              </div>

              <p className="text-sm mb-4">
                {gameState.lastLevelSummary.passed
                  ? `Selamat! Kamu melampaui ambang lulus ${GAME_CONFIG.passThresholdPercent}%. ${
                      gameState.lastLevelSummary.level.id < GAME_CONFIG.levels.length
                        ? 'Zona berikutnya telah terbuka!'
                        : 'Semua zona telah kamu taklukkan!'
                    }`
                  : `Dibutuhkan minimal ${GAME_CONFIG.passThresholdPercent}% jawaban benar tanpa kehabisan nyawa untuk membuka level berikutnya. Soal akan diacak ulang agar kamu makin mahir!`}
              </p>

              <div className="flex justify-center flex-wrap gap-3">
                {!gameState.lastLevelSummary.passed && (
                  <button
                    type="button"
                    onClick={() => startLevel(gameState.lastLevelSummary!.level.id)}
                    className="btn-3d btn-primary"
                  >
                    ↻ Ulangi Level {gameState.lastLevelSummary.level.id}
                  </button>
                )}
                {gameState.lastLevelSummary.passed &&
                  gameState.lastLevelSummary.level.id < GAME_CONFIG.levels.length && (
                    <button
                      type="button"
                      onClick={() => startLevel(gameState.lastLevelSummary!.level.id + 1)}
                      className="btn-3d btn-primary"
                    >
                      Lanjut ke Level {gameState.lastLevelSummary.level.id + 1} →
                    </button>
                  )}
                {completedCount >= GAME_CONFIG.levels.length && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGameState((prev) => ({ ...prev, screen: 'FINAL_REPORT' }));
                    }}
                    className="btn-3d btn-amber"
                  >
                    🏆 Lihat Laporan Akhir &amp; PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setGameState((prev) => ({ ...prev, screen: 'MAP' }));
                  }}
                  className="btn-3d"
                >
                  Kembali ke Peta
                </button>
              </div>
            </div>
          )}

          {gameState.screen === 'FINAL_REPORT' && (
            <div className="flex flex-col gap-4">
              <div className="card-3d">
                <div className="flex flex-wrap justify-between items-center gap-3.5">
                  <div>
                    <div className="text-xs font-bold text-sky-700">
                      {GAME_CONFIG.schoolName} · {GAME_CONFIG.subject}
                    </div>
                    <h1 className="pixel-title text-xl my-1">Laporan Hasil Petualangan</h1>
                    <div className="text-sm font-semibold text-slate-600">
                      Siswa: <strong>{gameState.playerName}</strong> (Kelas {gameState.playerClass}) · Tanggal:{' '}
                      {new Date().toLocaleDateString('id-ID')}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button type="button" onClick={downloadReportPDF} className="btn-3d btn-primary">
                      📄 Unduh Laporan PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGameState((prev) => ({ ...prev, screen: 'MAP' }));
                      }}
                      className="btn-3d"
                    >
                      Peta Level
                    </button>
                    <button type="button" onClick={() => setShowRestartModal(true)} className="btn-3d btn-amber">
                      ↺ Main Lagi
                    </button>
                  </div>
                </div>

                <div className="card-3d-soft grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                  <div>
                    <div className="text-xs text-slate-500 font-bold">Skor Total</div>
                    <div className="mono-num text-2xl font-extrabold text-green-700">{gameState.score}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-bold">Total Bintang</div>
                    <div className="mono-num text-2xl font-extrabold">{totalStars} / 12 ⭐</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-bold">Streak Terbaik</div>
                    <div className="mono-num text-2xl font-extrabold">{gameState.maxStreak}x 🔥</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 font-bold">Lencana Diraih</div>
                    <div className="mono-num text-2xl font-extrabold">
                      {gameState.badges.length} / {GAME_CONFIG.badges.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="card-3d">
                  <h2 className="pixel-title text-base mb-3">Capaian per Konsep (TP)</h2>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 text-left text-slate-500 text-xs">
                        <th className="py-2 px-2">Konsep / Level</th>
                        <th className="py-2 px-2">Bintang</th>
                        <th className="py-2 px-2">Benar/Salah</th>
                        <th className="py-2 px-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conceptStats.map((c) => {
                        const res = gameState.levelResults[c.level.id];
                        const stars = res ? res.stars : 0;
                        return (
                          <tr key={c.level.id} className="border-b border-slate-200">
                            <td className="py-2 px-2">
                              <strong>{c.level.code}</strong>
                              <div className="text-xs text-slate-500">{c.level.name}</div>
                            </td>
                            <td className="py-2 px-2">{'⭐'.repeat(stars) + '☆'.repeat(3 - stars)}</td>
                            <td className="py-2 px-2 mono-num">
                              <span className="text-green-700 font-extrabold">{c.correct}✓</span> /{' '}
                              <span className="text-red-600 font-extrabold">{c.wrong}✗</span>
                            </td>
                            <td
                              className={`py-2 px-2 text-xs font-extrabold ${
                                c.needsReview ? 'text-amber-700' : 'text-green-700'
                              }`}
                            >
                              {c.total === 0 ? 'Belum Dikerjakan' : c.needsReview ? 'Perlu Diulang' : 'Sangat Baik'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  <div className="mt-3.5 p-3 bg-amber-100 border-2 border-amber-600 rounded-[10px] text-sm font-semibold">
                    <strong>Saran Konsep yang Perlu Diulang:</strong>
                    <br />
                    {reviewList.length === 0
                      ? 'Luar biasa! Semua konsep telah kamu kuasai dengan akurasi sangat baik (≥ 80%).'
                      : reviewList.map((r) => `• ${r.level.code} (${r.level.name}): ${r.level.subtitle}`).join(' | ')}
                  </div>
                </div>

                <div className="card-3d">
                  <h2 className="pixel-title text-base mb-3">Lencana &amp; Papan Skor Top 5</h2>
                  <div className="flex flex-wrap gap-2 mb-3.5">
                    {GAME_CONFIG.badges.map((b) => {
                      const ok = gameState.badges.includes(b.id);
                      return (
                        <span
                          key={b.id}
                          className={`px-2.5 py-1.5 border-2 border-slate-800 rounded-lg text-xs font-bold ${
                            ok ? 'bg-amber-50' : 'bg-slate-100 opacity-45'
                          }`}
                        >
                          {b.icon} {b.title}
                        </span>
                      );
                    })}
                  </div>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 text-left text-slate-500 text-xs">
                        <th className="py-2 px-2">#</th>
                        <th className="py-2 px-2">Nama</th>
                        <th className="py-2 px-2">Kelas</th>
                        <th className="py-2 px-2">Skor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, i) => (
                        <tr key={`${row.name}-${i}`} className="border-b border-slate-200">
                          <td className="py-2 px-2 mono-num font-bold">{i + 1}</td>
                          <td className="py-2 px-2">{row.name}</td>
                          <td className="py-2 px-2">{row.kelas}</td>
                          <td className="py-2 px-2 mono-num font-bold">{row.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card-3d">
                <h2 className="pixel-title text-base mb-3">
                  Catatan Pembahasan Soal yang Salah ({wrongAnswers.length})
                </h2>
                {wrongAnswers.length === 0 ? (
                  <p className="m-0 font-bold text-green-700">
                    ✓ Tidak ada soal yang salah! Semua jawaban tercatat benar.
                  </p>
                ) : (
                  <div className="grid gap-3">
                    {wrongAnswers.map((item, idx) => (
                      <div key={item.questionId} className="card-3d-soft">
                        <div className="text-xs font-extrabold text-slate-500">
                          {idx + 1}. {item.tpCode} · {item.levelName}
                        </div>
                        <div className="font-extrabold my-1">{item.prompt}</div>
                        <div className="text-sm text-red-700">
                          <strong>Jawabanmu:</strong> {item.studentAnswer}
                        </div>
                        <div className="text-sm text-green-700">
                          <strong>Kunci Benar:</strong> {item.correctAnswer}
                        </div>
                        <div className="text-sm mt-1">
                          <strong>Pembahasan:</strong> {item.explanation}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Lencana */}
      {badgeToast && (
        <div
          className="fixed bottom-5 right-5 z-50 bg-amber-50 border-[3px] border-slate-800 rounded-[14px] shadow-[0_6px_0_#1e293b] p-4 max-w-[320px] badge-pop"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-3xl">{badgeToast.icon}</span>
            <div>
              <div className="pixel-title text-xs text-amber-700">LENCANA TERBUKA!</div>
              <div className="font-extrabold text-sm">{badgeToast.title}</div>
              <div className="text-xs text-slate-600">{badgeToast.desc}</div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Mulai Ulang */}
      {showRestartModal && (
        <div
          className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="max-w-[440px] w-full bg-white border-[3px] border-slate-800 rounded-[14px] shadow-[0_6px_0_#1e293b] p-5">
            <h2 id="modal-title" className="pixel-title text-base mt-0">
              Mulai Ulang Petualangan?
            </h2>
            <p className="my-3 text-slate-600 text-sm">
              Progres level, nyawa, dan skor sesi ini akan direset ke awal. Skor tertinggi di Papan Skor tetap tersimpan
              aman.
            </p>
            <div className="flex gap-2.5 justify-end flex-wrap">
              <button type="button" onClick={() => setShowRestartModal(false)} className="btn-3d">
                Batal
              </button>
              <button type="button" onClick={confirmRestart} className="btn-3d btn-danger">
                Ya, Mulai Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
