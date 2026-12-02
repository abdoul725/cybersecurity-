export type AppRoute =
  | 'landing'
  | 'login'
  | 'dashboard'
  | 'simulator'
  | 'learn'
  | 'tools'
  | 'admin';

export interface Profile {
  id: string;
  uid: string | null;
  email: string;
  fullName: string;
  role: 'user' | 'admin' | string;
  cyberScore: number;
  badges: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface DashboardStats {
  completedModules: number;
  totalModules: number;
  totalAttempts: number;
  correctAttempts: number;
  detectionAccuracy: number;
  totalScenarios: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface ModuleProgress {
  completed: boolean;
  quizScore: number;
  completedAt: string;
}

export interface LearningModule {
  id: string;
  title: string;
  category: string;
  summary: string;
  contentMarkdown: string;
  durationMins: number;
  quizQuestions: QuizQuestion[];
  sortOrder: number;
  progress: ModuleProgress | null;
}

export interface PhishingScenario {
  id: string;
  channel: 'email' | 'sms' | 'whatsapp';
  senderName: string;
  senderAddressOrNumber: string;
  subject: string | null;
  body: string;
  suspiciousLink: string | null;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  attempted?: boolean;
  lastAttempt?: {
    userVerdict: 'phishing' | 'safe';
    isCorrect: boolean;
    createdAt: string;
  } | null;
  isPhishing?: boolean;
  redFlags?: string[];
}

export interface PhishingAttemptRecord {
  id: string;
  userId: string;
  scenarioId: string;
  userVerdict: 'phishing' | 'safe';
  isCorrect: boolean;
  createdAt: string;
}

export interface AdminAnalytics {
  metrics: {
    totalUsers: number;
    avgCyberScore: number;
    overallFailRate: number;
    totalAttempts: number;
    totalScenarios: number;
    totalModules: number;
  };
  mostFailedScenarios: Array<{
    id: string;
    label: string;
    senderName: string;
    channel: string;
    difficulty: string;
    isPhishing: boolean;
    totalAttempts: number;
    failedAttempts: number;
    failRate: number;
  }>;
  scenarios: PhishingScenario[];
  modules: LearningModule[];
}
