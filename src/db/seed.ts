import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  learningModules,
  phishingAttempts,
  phishingScenarios,
  profiles,
  userModuleProgress,
  type QuizQuestion,
} from './schema.ts';

interface SeedModule {
  title: string;
  category: string;
  summary: string;
  contentMarkdown: string;
  durationMins: number;
  sortOrder: number;
  quizQuestions: QuizQuestion[];
}

const SEED_MODULES: SeedModule[] = [
  {
    title: 'Password Hygiene & 2FA',
    category: 'Authentication',
    summary:
      'Replace predictable PINs and reused passwords with resilient passphrases and app-based two-factor authentication.',
    durationMins: 6,
    sortOrder: 1,
    contentMarkdown: `### Why Nigerian Accounts Get Compromised First
Credential stuffing attacks exploit reused passwords across betting sites, e-commerce apps, and email accounts. When attackers breach one low-security forum, they test the same email and password on your banking email and fintech wallets.

### Building Unbreakable Passphrases
- **Use 12+ characters with 4 unrelated words**: Example: \`Mango-Lagos-Bridge-84!\` is easy to remember and takes centuries to crack.
- **Never use personal anchors**: Avoid phone numbers, birth years, \`Nigeria123\`, or football club names.
- **Unique banking email password**: Your primary email resets every bank and fintech account you own—treat it like a physical vault key.

### Moving Beyond SMS OTPs
In Nigeria, SIM swap fraud and SS7 interception make SMS one-time passwords vulnerable. Whenever a platform supports it:
1. Enable **Authenticator App 2FA** (Google Authenticator, Microsoft Authenticator, or Authy).
2. Lock your banking apps with separate transaction PINs that differ from your ATM card PIN.
3. Store recovery backup codes offline in a secure place.`,
    quizQuestions: [
      {
        question: 'Which password offers the strongest protection against automated cracking tools?',
        options: [
          'Lagos2026!',
          '08031234567',
          'Kano-Timber-River-92!',
          'Password@123',
        ],
        correct_index: 2,
        explanation:
          'Long, multi-word passphrases with mixed characters maximize entropy and defeat dictionary and brute-force attacks.',
      },
      {
        question: 'Why is an Authenticator App safer than SMS for Two-Factor Authentication?',
        options: [
          'It works even without internet or cellular signal and resists SIM-swap attacks',
          'It automatically shares your OTP with your bank branch',
          'It does not require a password to log in',
          'SMS codes expire after 30 days',
        ],
        correct_index: 0,
        explanation:
          'Authenticator apps generate time-based codes locally on your device, so attackers who hijack your SIM card cannot intercept them.',
      },
      {
        question: 'What is the safest habit for your primary email account password?',
        options: [
          'Use the same password as your shopping apps so you never forget it',
          'Keep a unique password used nowhere else, protected by 2FA',
          'Write it in your WhatsApp Saved Messages',
          'Change only the last digit every year',
        ],
        correct_index: 1,
        explanation:
          'Because password resets for banks and fintech wallets go to your email, your email password must never be reused elsewhere.',
      },
    ],
  },
  {
    title: 'Mobile Banking & BVN/SIM Swap Protection',
    category: 'Financial Security',
    summary:
      'Spot fake CBN/BVN alerts, defend against telco SIM-swap callers, and secure your fintech and USSD channels.',
    durationMins: 8,
    sortOrder: 2,
    contentMarkdown: `### Understanding BVN & NIN Boundaries
Your **Bank Verification Number (BVN)** and **National Identity Number (NIN)** are sensitive identity anchors. Fraudsters build urgency around fake Central Bank of Nigeria (CBN) compliance deadlines to harvest them alongside your ATM card details.

### Golden Rules of Nigerian Banking Security
- **Zero-link policy**: Nigerian commercial banks and licensed fintechs (GTBank, Zenith, Access, UBA, OPay, PalmPay, Kuda) will **never** ask you to click an external link to "unblock" or "upgrade" your BVN.
- **Never share Card PAN, CVV, PIN, or OTP**: Even someone calling with your exact account balance and full name may be a social engineer reading leaked data.
- **Verify via official channels**: Hang up immediately and dial your bank's official USSD code or call the number printed on the back of your debit card.

### Defending Against SIM-Swap Fraud
Attackers impersonate MTN, Airtel, Glo, or 9mobile support claiming you need to dial a code or share an OTP for a "5G SIM upgrade." Once they port your number to a blank SIM, they trigger USSD transfers and password resets.
- Set a **SIM Lock PIN** in your phone's cellular settings.
- Never dial unfamiliar \`*21*\` or \`*401*\` call-forwarding codes dictated by callers.`,
    quizQuestions: [
      {
        question:
          'A caller claims to be from your bank fraud desk, reads your full name, and asks for the 6-digit OTP sent to your phone to cancel a suspicious transfer. What should you do?',
        options: [
          'Read out the OTP quickly before the money leaves',
          'Ask for their staff ID number, then share the code',
          'Hang up immediately and contact your bank through their official app or branch',
          'Forward the SMS to their WhatsApp number',
        ],
        correct_index: 2,
        explanation:
          'Bank staff never need your OTP to block fraud—attackers request the OTP specifically to authorize the fraudulent transfer.',
      },
      {
        question: 'How do attackers typically execute a SIM-swap or call-forwarding hijack?',
        options: [
          'By tricking you into dialing call-forwarding codes or confirming a telco verification OTP',
          'By sending a high-resolution image on Instagram',
          'By charging your phone on a wall outlet',
          'By viewing your public bank account number',
        ],
        correct_index: 0,
        explanation:
          'Social engineers pose as telecom agents offering network upgrades to trick victims into forwarding calls/SMS or approving a SIM replacement.',
      },
      {
        question: 'Which statement about BVN verification is true?',
        options: [
          'CBN sends random SMS links weekly asking for your ATM PIN to keep your BVN active',
          'Legitimate BVN updates happen in-branch or inside your verified banking app—never via random HTTP links',
          'Sharing your BVN and card CVV online is safe as long as the site has a bank logo',
          'You must pay a WhatsApp agent to link your BVN',
        ],
        correct_index: 1,
        explanation:
          'Logos can be copied in seconds. Official BVN/NIN linkage only occurs inside authenticated banking apps or verified bank branches.',
      },
    ],
  },
  {
    title: 'WhatsApp & Social Engineering Defense',
    category: 'Messaging & Social',
    summary:
      'Stop 6-digit WhatsApp hijackers, recognize compromised friend accounts, and neutralize fake NYSC, JAMB, and grant scams.',
    durationMins: 7,
    sortOrder: 3,
    contentMarkdown: `### Anatomy of the 6-Digit WhatsApp Hijack
One of the fastest-spreading scams in West Africa starts with a friendly message from a familiar contact—or an alumni group admin—saying: *"I accidentally typed your number while setting up my WhatsApp. Please send me the 6-digit code you just got."*

In reality, the attacker just triggered a fresh login to **your** WhatsApp account. The moment you share those 6 digits, you are locked out and your contacts receive urgent money requests in your name.

### Mandatory WhatsApp Hardening
1. Open **Settings → Account → Two-step verification** and set a **6-digit PIN** plus a recovery email.
2. Never share any SMS verification code, even if the message appears to come from a close relative or pastor.
3. Verify urgent money requests from friends via a **direct voice call**—never trust text-only pleas for POS transfers.

### Spotting Portal & Grant Scams
Fake NYSC mobilization, JAMB CAPS upgrades, and Federal Government palliative links rely on domain lookalikes and URL shorteners (\`bit.ly\`, \`tinyurl\`) paired with countdown timers. Always type official \`.gov.ng\` or \`.edu.ng\` addresses manually.`,
    quizQuestions: [
      {
        question:
          'Your close friend messages you on WhatsApp asking for a 6-digit SMS code that arrived on your phone by mistake. What is happening?',
        options: [
          'WhatsApp is testing group backup encryption',
          'Your friend’s account is likely compromised and an attacker is trying to hijack your WhatsApp',
          'Your telecom provider is crediting bonus airtime',
          'It is safe to share if you already know the friend',
        ],
        correct_index: 1,
        explanation:
          'Attack chains compromise one friend’s account and message their entire contact list to steal more 6-digit registration codes.',
      },
      {
        question: 'Which WhatsApp setting blocks an attacker from taking over your account even if they steal your SIM or SMS code?',
        options: [
          'Disappearing Messages',
          'Dark Mode Wallpaper',
          'Two-Step Verification PIN',
          'Read Receipts Off',
        ],
        correct_index: 2,
        explanation:
          'WhatsApp Two-Step Verification requires a personal 6-digit PIN whenever the phone number is registered on a new device.',
      },
      {
        question:
          'A viral broadcast claims the government is paying ₦50,000 grants via "fg-grant-claim.xyz" and asks you to share with 10 groups first. What is the clearest red flag?',
        options: [
          'Official Nigerian government portals use verified .gov.ng domains and never require WhatsApp chain sharing',
          'The grant amount is paid in Naira',
          'The message arrived in the afternoon',
          'The link uses HTTPS',
        ],
        correct_index: 0,
        explanation:
          'Mandatory WhatsApp forwarding and unofficial .xyz domains are classic hallmarks of credential-harvesting and ad-fraud scams.',
      },
    ],
  },
  {
    title: 'Safe Public Wi-Fi & Device Security',
    category: 'Device & Network',
    summary:
      'Protect mobile transactions from rogue public hotspots, verify SSL domains, and lock down lost or stolen devices.',
    durationMins: 5,
    sortOrder: 4,
    contentMarkdown: `### The Hidden Danger of Free Public Wi-Fi
Open Wi-Fi networks at cafés, hotels, airports, and co-working lounges are easy targets for **Evil Twin** hotspots—rogue access points named \`Free_Airport_WiFi\` controlled by an attacker nearby.

### Safe Habits on Untrusted Networks
- **Switch to mobile data for banking**: Whenever you open a banking app, fintech wallet, or government portal, turn off public Wi-Fi and use your cellular 4G/5G connection.
- **Disable Auto-Join**: Turn off automatic connection to open networks so your phone does not silently reconnect to spoofed SSIDs.
- **Inspect the full URL**: Confirm \`https://\` is present and read the domain right before the first \`/\`. In \`https://gtbank.com.verify-ng.info/login\`, the true owner is \`verify-ng.info\`, not GTBank.

### Physical Device Lockdown
Phone theft in transit happens fast. Ensure you have:
- A strong **6-digit or alphanumeric device passcode** (not \`0000\` or simple swipe patterns).
- **SIM PIN lock** enabled so thieves cannot pull your SIM into another phone to receive bank OTPs.
- **Find My Device / Find My iPhone** active for remote wipe.`,
    quizQuestions: [
      {
        question: 'You are sitting at an airport lounge on free open Wi-Fi and need to make a ₦150,000 bank transfer. What is the safest choice?',
        options: [
          'Use the airport Wi-Fi since the banking app has a logo',
          'Disconnect from public Wi-Fi and switch to your personal mobile data (4G/5G)',
          'Ask a stranger for their hotspot password',
          'Log in through an unencrypted HTTP browser link',
        ],
        correct_index: 1,
        explanation:
          'Cellular data is encrypted between your device and the carrier tower, avoiding local man-in-the-middle interception on open Wi-Fi.',
      },
      {
        question: 'Which domain actually belongs to the real Access Bank website?',
        options: [
          'https://accessbankplc.com.account-verify.net/login',
          'http://access-bank-ng-update.com',
          'https://www.accessbankplc.com/personal',
          'https://accessbank-nigeria.xyz/bvn',
        ],
        correct_index: 2,
        explanation:
          'The registered root domain sits immediately before the first single slash (accessbankplc.com). Subdomain tricks like accessbankplc.com.account-verify.net belong to account-verify.net.',
      },
      {
        question: 'Why should you enable a SIM PIN on your smartphone?',
        options: [
          'It doubles your battery life',
          'It prevents a thief who steals your phone from moving your SIM card to another device to intercept bank OTPs',
          'It increases mobile download speed',
          'It removes the need for a screen lock',
        ],
        correct_index: 1,
        explanation:
          'If your phone is stolen, a SIM PIN prevents the thief from inserting your SIM into another handset to receive SMS banking alerts and reset codes.',
      },
    ],
  },
];

interface SeedScenario {
  channel: 'email' | 'sms' | 'whatsapp';
  senderName: string;
  senderAddressOrNumber: string;
  subject: string | null;
  body: string;
  suspiciousLink: string | null;
  isPhishing: boolean;
  redFlags: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

const SEED_SCENARIOS: SeedScenario[] = [
  {
    channel: 'email',
    senderName: 'GTBank Security Desk',
    senderAddressOrNumber: 'alerts@gtbank-bvn-verify.com',
    subject: 'URGENT: Re-validate Your BVN Within 24 Hours or Account Suspension',
    body: 'Dear Valued Customer,\n\nIn compliance with CBN Directive 2026-04, your Guaranty Trust Bank account has been flagged for incomplete BVN linkage. Failure to confirm your BVN, ATM Card PIN, and Date of Birth within 24 hours will result in permanent NIBSS account restriction.\n\nClick the verification portal below to secure your funds immediately.',
    suspiciousLink: 'http://gtbank-bvn-verify.com/portal/login',
    isPhishing: true,
    difficulty: 'Beginner',
    redFlags: [
      'Lookalike sender domain "gtbank-bvn-verify.com" instead of the official "gtbank.com" domain.',
      'Uses an unencrypted "http://" link rather than HTTPS.',
      'Demands your ATM Card PIN and BVN through an external web form—banks never request PINs online.',
      'Creates panic with a 24-hour account suspension threat to rush your judgment.',
    ],
  },
  {
    channel: 'whatsapp',
    senderName: 'Tunde (Old School Group)',
    senderAddressOrNumber: '+234 803 419 8821',
    subject: null,
    body: 'Abeg help me quick! I mistakenly entered your phone number while recovering my WhatsApp on my new phone. You will get a 6-digit SMS code just now. Please forward the 6 digits to me sharp-sharp, my business chats are stuck.',
    suspiciousLink: null,
    isPhishing: true,
    difficulty: 'Beginner',
    redFlags: [
      'Classic WhatsApp 6-digit account hijacking script—the attacker initiated a login on YOUR phone number.',
      'The SMS from WhatsApp explicitly warns: "Do not share this code with anyone."',
      'Even if the sender looks like a friend, their WhatsApp account has likely already been compromised.',
    ],
  },
  {
    channel: 'sms',
    senderName: 'NYSC-PORTAL',
    senderAddressOrNumber: '+234 701 992 0144',
    subject: null,
    body: 'NYSC Mobilization Alert: Your Batch C Call-Up Letter & N77,000 allowance clearance is pending biometric check. Confirm your NIN and debit card details before 5PM Friday to avoid redeployment: https://bit.ly/nysc-clearance-ng',
    suspiciousLink: 'https://bit.ly/nysc-clearance-ng',
    isPhishing: true,
    difficulty: 'Intermediate',
    redFlags: [
      'Sent from an ordinary 11-digit personal mobile number (+234 701...) instead of an official portal alert.',
      'Masks the true destination behind a "bit.ly" URL shortener.',
      'Requests debit card details for NYSC allowance clearance—official NYSC operations happen solely on portal.nysc.org.ng.',
    ],
  },
  {
    channel: 'email',
    senderName: 'Paystack Receipts',
    senderAddressOrNumber: 'receipts@paystack.com',
    subject: 'Your payment receipt from Eko Bookshop Ltd (₦14,500.00)',
    body: 'Hi Adaobi,\n\nYour card payment of NGN 14,500.00 to Eko Bookshop Ltd was successful.\nTransaction Reference: PSK-98421044\n\nNo action is required on your part. If you did not authorize this transaction, sign in directly via your banking app or write to support@paystack.com.',
    suspiciousLink: 'https://paystack.com/receipts',
    isPhishing: false,
    difficulty: 'Beginner',
    redFlags: [
      'Authentic sender domain (@paystack.com) with matching official HTTPS receipt domain.',
      'Informational transaction receipt—does not ask you to enter passwords, PINs, or OTPs.',
      'Instructs you to open your banking app independently if unrecognized, rather than forcing an urgent login link.',
    ],
  },
  {
    channel: 'whatsapp',
    senderName: 'DHL Express Nigeria',
    senderAddressOrNumber: '+234 908 112 7734',
    subject: null,
    body: 'Good day, your international parcel (Waybill #NG-44902) is held at Murtala Muhammed Cargo Terminal due to an unpaid customs clearance fee of ₦3,200. Complete payment on our dispatch link within 3 hours to release delivery.',
    suspiciousLink: 'http://197.210.84.12/dhl-ng-customs/pay',
    isPhishing: true,
    difficulty: 'Intermediate',
    redFlags: [
      'Suspicious URL uses a raw numeric IP address (197.210.84.12) instead of dhl.com.',
      'Uses insecure "http://" protocol for a supposed payment portal.',
      'Delivered via an unverified personal WhatsApp mobile number with high-urgency countdown pressure.',
    ],
  },
  {
    channel: 'sms',
    senderName: 'ZENITHBANK',
    senderAddressOrNumber: 'ZENITHBANK',
    subject: null,
    body: 'Acct: 204***8192 Desc: NIP/OPAY/CHIDINMA O. Amt: CR NGN25,000.00 Date: 02-Dec-2026 10:14 Bal: NGN142,850.50. Never share your PIN, OTP, or password with anyone.',
    suspiciousLink: null,
    isPhishing: false,
    difficulty: 'Intermediate',
    redFlags: [
      'Sent from an official registered alphanumeric sender ID (ZENITHBANK).',
      'Properly masks the account number (204***8192) and contains zero clickable links.',
      'Includes an explicit security reminder never to share your PIN, OTP, or password.',
    ],
  },
  {
    channel: 'email',
    senderName: 'JAMB e-Facility Support',
    senderAddressOrNumber: 'noreply@jamb-efacility.org.ng.verify-portal.info',
    subject: 'Action Required: 2026 UTME Result Upgrade & CAPS Admission Sync',
    body: 'Candidate Notification:\n\nYour 2026 UTME profile is eligible for institutional CAPS synchronization and score review. Sign in with your JAMB Profile Code and personal email password within 12 hours to lock your admission slot.',
    suspiciousLink: 'https://jamb-efacility.org.ng.verify-portal.info/login',
    isPhishing: true,
    difficulty: 'Advanced',
    redFlags: [
      'Subdomain spoofing deception: "jamb-efacility.org.ng" is merely a prefix subdomain controlled by "verify-portal.info".',
      'Asks for your personal email password—legitimate portals never require your email login password.',
      'Claims to offer a "UTME Result Upgrade", a classic Nigerian exam-portal scam hook.',
    ],
  },
  {
    channel: 'whatsapp',
    senderName: 'Access Bank Official',
    senderAddressOrNumber: 'Access Bank Verified Business',
    subject: null,
    body: 'Hello, this is a confirmation that your email alert preference update was completed inside the AccessMore mobile app. No further action is required. If you need assistance, dial *901# or visit any Access Bank branch.',
    suspiciousLink: null,
    isPhishing: false,
    difficulty: 'Advanced',
    redFlags: [
      'Confirms an in-app preference change without embedding any clickable URLs.',
      'Never requests BVN, card details, PINs, or 6-digit OTP codes.',
      'Directs customers strictly to the official *901# USSD code or physical bank branches.',
    ],
  },
];

let seededDone = false;
let seedingPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seededDone) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      const [{ value: moduleCount }] = await db.select({ value: count() }).from(learningModules);
      let insertedModules: (typeof learningModules.$inferSelect)[] = [];
      if (moduleCount === 0) {
        insertedModules = await db
          .insert(learningModules)
          .values(SEED_MODULES)
          .returning();
      } else {
        insertedModules = await db.select().from(learningModules);
      }

      const [{ value: scenarioCount }] = await db
        .select({ value: count() })
        .from(phishingScenarios);
      let insertedScenarios: (typeof phishingScenarios.$inferSelect)[] = [];
      if (scenarioCount === 0) {
        insertedScenarios = await db
          .insert(phishingScenarios)
          .values(SEED_SCENARIOS)
          .returning();
      } else {
        insertedScenarios = await db.select().from(phishingScenarios);
      }

      const [{ value: profileCount }] = await db.select({ value: count() }).from(profiles);
      if (profileCount === 0) {
        const seededProfiles = await db
          .insert(profiles)
          .values([
            {
              email: 'tunde.adebayo@demo.cyberguard.ng',
              fullName: 'Tunde Adebayo',
              role: 'user',
              cyberScore: 65,
              badges: ['Phish Spotter'],
              isDemo: true,
            },
            {
              email: 'admin.defense@demo.cyberguard.ng',
              fullName: 'Amina Bello',
              role: 'admin',
              cyberScore: 95,
              badges: ['Phish Spotter', '2FA Defender', 'Scam Proof'],
              isDemo: true,
            },
            {
              email: 'chidi.okafor@lagosfin.ng',
              fullName: 'Chidi Okafor',
              role: 'user',
              cyberScore: 45,
              badges: [],
              isDemo: false,
            },
            {
              email: 'zainab.yusuf@abujatech.ng',
              fullName: 'Zainab Yusuf',
              role: 'user',
              cyberScore: 80,
              badges: ['Phish Spotter', '2FA Defender'],
              isDemo: false,
            },
          ])
          .returning();

        const demoUser = seededProfiles[0];
        const chidi = seededProfiles[2];
        const zainab = seededProfiles[3];

        if (insertedModules.length > 0 && demoUser && zainab) {
          await db.insert(userModuleProgress).values([
            {
              userId: demoUser.id,
              moduleId: insertedModules[0].id,
              completed: true,
              quizScore: 100,
            },
            {
              userId: zainab.id,
              moduleId: insertedModules[0].id,
              completed: true,
              quizScore: 100,
            },
            {
              userId: zainab.id,
              moduleId: insertedModules[1].id,
              completed: true,
              quizScore: 100,
            },
          ]);
        }

        if (insertedScenarios.length >= 7 && demoUser && chidi && zainab) {
          await db.insert(phishingAttempts).values([
            {
              userId: demoUser.id,
              scenarioId: insertedScenarios[0].id,
              userVerdict: 'phishing',
              isCorrect: true,
            },
            {
              userId: demoUser.id,
              scenarioId: insertedScenarios[1].id,
              userVerdict: 'phishing',
              isCorrect: true,
            },
            {
              userId: chidi.id,
              scenarioId: insertedScenarios[0].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: chidi.id,
              scenarioId: insertedScenarios[1].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: chidi.id,
              scenarioId: insertedScenarios[2].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: chidi.id,
              scenarioId: insertedScenarios[6].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: zainab.id,
              scenarioId: insertedScenarios[0].id,
              userVerdict: 'phishing',
              isCorrect: true,
            },
            {
              userId: zainab.id,
              scenarioId: insertedScenarios[2].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: zainab.id,
              scenarioId: insertedScenarios[6].id,
              userVerdict: 'safe',
              isCorrect: false,
            },
            {
              userId: zainab.id,
              scenarioId: insertedScenarios[4].id,
              userVerdict: 'phishing',
              isCorrect: true,
            },
          ]);
        }
      }

      seededDone = true;
    } catch (err) {
      console.error('Database seeding failed:', err);
      seedingPromise = null;
      throw new Error('Failed to initialize CyberGuard NG data.', { cause: err });
    }
  })();

  return seedingPromise;
}
