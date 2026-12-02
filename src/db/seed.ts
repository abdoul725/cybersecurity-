import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  incidents,
  incidentUpdates,
  profiles,
  securityAdvisories,
} from './schema.ts';

let seededDone = false;
let seedingPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seededDone) return;
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    try {
      const [{ value: profileCount }] = await db.select({ value: count() }).from(profiles);
      let allProfiles: (typeof profiles.$inferSelect)[] = [];

      if (profileCount === 0) {
        allProfiles = await db
          .insert(profiles)
          .values([
            {
              email: 'musa.garba@fud.edu.ng',
              fullName: 'Musa Garba',
              role: 'reporter',
              affiliation: 'Student',
              departmentOrFaculty: 'Faculty of Computing and Information Technology',
              staffOrRegNo: 'FUD/CSC/22/1045',
              isDemo: true,
            },
            {
              email: 'aisha.sani@fud.edu.ng',
              fullName: 'Aisha Sani',
              role: 'analyst',
              affiliation: 'ICT / CSIRT',
              departmentOrFaculty: 'ICT Directorate',
              staffOrRegNo: 'FUD/ICT/CSIRT/04',
              isDemo: true,
            },
            {
              email: 'ibrahim.kazaure@fud.edu.ng',
              fullName: 'Dr. Ibrahim Kazaure',
              role: 'admin',
              affiliation: 'ICT / CSIRT',
              departmentOrFaculty: 'ICT Directorate',
              staffOrRegNo: 'FUD/ICT/DIR/01',
              isDemo: true,
            },
            {
              email: 'hauwa.bello@fud.edu.ng',
              fullName: 'Hauwa Bello',
              role: 'reporter',
              affiliation: 'Academic Staff',
              departmentOrFaculty: 'Faculty of Science',
              staffOrRegNo: 'FUD/FSC/118',
              isDemo: false,
            },
          ])
          .returning();
      } else {
        allProfiles = await db.select().from(profiles);
      }

      const reporter = allProfiles.find((p) => p.role === 'reporter') ?? allProfiles[0];
      const staffReporter =
        allProfiles.find((p) => p.email === 'hauwa.bello@fud.edu.ng') ?? reporter;
      const analyst = allProfiles.find((p) => p.role === 'analyst') ?? allProfiles[0];
      const admin = allProfiles.find((p) => p.role === 'admin') ?? analyst;

      const [{ value: advisoryCount }] = await db
        .select({ value: count() })
        .from(securityAdvisories);

      if (advisoryCount === 0) {
        await db.insert(securityAdvisories).values([
          {
            title: 'Fake FUD Student Portal & Course Registration Phishing Links on WhatsApp',
            severity: 'Critical',
            summary:
              'External attackers are circulating lookalike domains (fud-edu-ng.portal-verify.xyz) claiming emergency hostel and examination clearance.',
            recommendedAction:
              'Always verify the browser URL ends strictly in fud.edu.ng before entering your matriculation number or portal password. Report suspicious links immediately via this portal.',
            publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
          },
          {
            title: 'Beware of Unofficial "FUD-Free-Student-WiFi" Rogue Hotspots',
            severity: 'High',
            summary:
              'An unauthorized captive portal mimicking campus Wi-Fi was detected near the University Library and Faculty of Computing corridors.',
            recommendedAction:
              'Connect only to official encrypted FUD campus SSIDs managed by the ICT Directorate. Do not enter your university credentials on unverified open Wi-Fi login pages.',
            publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 36),
          },
          {
            title: 'Mandatory USB Drive Malware Scanning in ICT Centre & Departmental Labs',
            severity: 'Medium',
            summary:
              'Shortcut-hiding USB malware has been observed on shared printing kiosks and student flash drives across computing laboratories.',
            recommendedAction:
              'Scan all removable drives with updated endpoint antivirus before opening files, and avoid disabling Windows Defender on departmental workstations.',
            publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
          },
        ]);
      }

      const [{ value: incidentCount }] = await db.select({ value: count() }).from(incidents);

      if (incidentCount === 0 && reporter && analyst && admin) {
        const now = Date.now();
        const seededIncidents = await db
          .insert(incidents)
          .values([
            {
              trackingCode: 'FUD-INC-2026-001',
              reporterId: reporter.id,
              assignedAnalystId: analyst.id,
              title: 'Lookalike FUD Student Portal Harvesting Matric & Course Registration Logins',
              category: 'Phishing & Credential Theft',
              severity: 'Critical',
              status: 'Investigating',
              affectedSystem: 'FUD Student/Staff Portal',
              campusLocation: 'Main Campus - Dutse',
              description:
                'A WhatsApp broadcast sent to 300-level Computing students claims late registration fee penalties unless students verify their portal passwords on an external link.',
              iocNotes:
                'URL: http://fud-edu-ng.portal-verify.xyz/auth | Registrar spoof email: registrar-portal@fud-verify.xyz',
              resolutionSummary: null,
              createdAt: new Date(now - 1000 * 60 * 60 * 18),
              updatedAt: new Date(now - 1000 * 60 * 60 * 3),
            },
            {
              trackingCode: 'FUD-INC-2026-002',
              reporterId: reporter.id,
              assignedAnalystId: analyst.id,
              title: 'USB Worm Spreading Shortcut Malware Across Computing Lab Workstations',
              category: 'Malware / Ransomware',
              severity: 'High',
              status: 'Contained',
              affectedSystem: 'Departmental PC / Lab',
              campusLocation: 'Computer Lab / ICT Centre',
              description:
                'Four workstations in Software Lab B show hidden folders replaced by .lnk shortcut executables after a student plugged in an infected flash drive.',
              iocNotes:
                'Artifact: USB_DOCS_2026.lnk | Temp script: %APPDATA%\\svchost_upd.vbs',
              resolutionSummary: null,
              createdAt: new Date(now - 1000 * 60 * 60 * 44),
              updatedAt: new Date(now - 1000 * 60 * 60 * 6),
            },
            {
              trackingCode: 'FUD-INC-2026-003',
              reporterId: staffReporter.id,
              assignedAnalystId: analyst.id,
              title: 'Rogue "FUD-Free-Student-WiFi" Evil Twin Access Point Near University Library',
              category: 'Campus Network & Wi-Fi Anomaly',
              severity: 'High',
              status: 'Triaged',
              affectedSystem: 'Campus Wi-Fi',
              campusLocation: 'Main Campus - Dutse',
              description:
                'Students sitting near the University Library noticed an unencrypted SSID prompting for FUD portal credentials inside a generic HTML captive portal.',
              iocNotes: 'Observed BSSID: 02:1A:11:FE:9C:40 (Channel 6, 2.4GHz)',
              resolutionSummary: null,
              createdAt: new Date(now - 1000 * 60 * 60 * 28),
              updatedAt: new Date(now - 1000 * 60 * 60 * 10),
            },
            {
              trackingCode: 'FUD-INC-2026-004',
              reporterId: staffReporter.id,
              assignedAnalystId: null,
              title: 'Suspicious Outbound Bulk Messages Sent From Faculty Staff Email Account',
              category: 'Account Compromise (Portal/Email/LMS)',
              severity: 'Medium',
              status: 'Submitted',
              affectedSystem: 'Official Email',
              campusLocation: 'Off-Campus / Remote',
              description:
                'Colleagues reported receiving PDF invoice attachments from my official FUD email address at 02:15 AM when I was not logged in.',
              iocNotes: 'Unknown sign-in IP observed in mail header: 41.190.28.114',
              resolutionSummary: null,
              createdAt: new Date(now - 1000 * 60 * 60 * 5),
              updatedAt: new Date(now - 1000 * 60 * 60 * 5),
            },
            {
              trackingCode: 'FUD-INC-2026-005',
              reporterId: reporter.id,
              assignedAnalystId: admin.id,
              title: 'Unauthenticated Directory Listing Discovered on Departmental Timetable Microsite',
              category: 'Unauthorized Access / Data Exposure',
              severity: 'Medium',
              status: 'Resolved',
              affectedSystem: 'FUD Student/Staff Portal',
              campusLocation: 'Main Campus - Dutse',
              description:
                'Visiting the /uploads/ path on the departmental timetable page displayed raw directory listings of uploaded PDFs and draft spreadsheets.',
              iocNotes: 'Path: /timetable/uploads/ (HTTP 200 Autoindex enabled)',
              resolutionSummary:
                'Disabled directory indexing in Nginx configuration, audited HTTP access logs confirming zero unauthorized sensitive downloads, and issued security advisory.',
              createdAt: new Date(now - 1000 * 60 * 60 * 96),
              updatedAt: new Date(now - 1000 * 60 * 60 * 24),
            },
            {
              trackingCode: 'FUD-INC-2026-006',
              reporterId: staffReporter.id,
              assignedAnalystId: analyst.id,
              title: 'Automated Credential Stuffing Spike Targeting Exam Result Portal Login',
              category: 'Website Defacement / Service Disruption',
              severity: 'Critical',
              status: 'Investigating',
              affectedSystem: 'FUD Student/Staff Portal',
              campusLocation: 'Main Campus - Dutse',
              description:
                'Portal response latency degraded sharply during afternoon peak hours due to thousands of automated login POST requests per minute.',
              iocNotes: 'Source IPs: 185.220.101.44, 91.132.147.82 (~4,200 req/min)',
              resolutionSummary: null,
              createdAt: new Date(now - 1000 * 60 * 60 * 14),
              updatedAt: new Date(now - 1000 * 60 * 60 * 2),
            },
          ])
          .returning();

        const inc1 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-001');
        const inc2 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-002');
        const inc3 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-003');
        const inc4 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-004');
        const inc5 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-005');
        const inc6 = seededIncidents.find((i) => i.trackingCode === 'FUD-INC-2026-006');

        const updatesToInsert = [];

        if (inc1) {
          updatesToInsert.push(
            {
              incidentId: inc1.id,
              actorId: reporter.id,
              updateType: 'Status Change',
              message: 'Incident submitted via FUD-CSIRT Portal.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 18),
            },
            {
              incidentId: inc1.id,
              actorId: analyst.id,
              updateType: 'Status Change',
              message: 'Triaged as Critical phishing campaign and assigned to SOC Analyst Aisha Sani.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 15),
            },
            {
              incidentId: inc1.id,
              actorId: analyst.id,
              updateType: 'Investigation Note',
              message:
                'Registrar WHOIS lookup shows domain registered 48 hours ago behind Cloudflare. Coordinating registrar abuse takedown.',
              isInternalOnly: true,
              createdAt: new Date(now - 1000 * 60 * 60 * 8),
            },
            {
              incidentId: inc1.id,
              actorId: analyst.id,
              updateType: 'Containment Action',
              message:
                'Blocked fud-edu-ng.portal-verify.xyz across campus DNS resolvers and published Critical WhatsApp advisory.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 3),
            }
          );
        }

        if (inc2) {
          updatesToInsert.push(
            {
              incidentId: inc2.id,
              actorId: reporter.id,
              updateType: 'Status Change',
              message: 'Incident submitted via FUD-CSIRT Portal.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 44),
            },
            {
              incidentId: inc2.id,
              actorId: analyst.id,
              updateType: 'Containment Action',
              message:
                'Disconnected infected Lab B machines from departmental VLAN and launched full endpoint malware remediation.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 6),
            }
          );
        }

        if (inc3) {
          updatesToInsert.push(
            {
              incidentId: inc3.id,
              actorId: staffReporter.id,
              updateType: 'Status Change',
              message: 'Incident submitted via FUD-CSIRT Portal.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 28),
            },
            {
              incidentId: inc3.id,
              actorId: analyst.id,
              updateType: 'Status Change',
              message: 'Triaged for physical RF sweep by Network Operations team near University Library.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 10),
            }
          );
        }

        if (inc4) {
          updatesToInsert.push({
            incidentId: inc4.id,
            actorId: staffReporter.id,
            updateType: 'Status Change',
            message: 'Incident submitted via FUD-CSIRT Portal.',
            isInternalOnly: false,
            createdAt: new Date(now - 1000 * 60 * 60 * 5),
          });
        }

        if (inc5) {
          updatesToInsert.push(
            {
              incidentId: inc5.id,
              actorId: reporter.id,
              updateType: 'Status Change',
              message: 'Incident submitted via FUD-CSIRT Portal.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 96),
            },
            {
              incidentId: inc5.id,
              actorId: admin.id,
              updateType: 'Resolution',
              message:
                'Directory listing disabled on web server and verified across all departmental subdomains.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 24),
            }
          );
        }

        if (inc6) {
          updatesToInsert.push(
            {
              incidentId: inc6.id,
              actorId: staffReporter.id,
              updateType: 'Status Change',
              message: 'Incident submitted via FUD-CSIRT Portal.',
              isInternalOnly: false,
              createdAt: new Date(now - 1000 * 60 * 60 * 14),
            },
            {
              incidentId: inc6.id,
              actorId: analyst.id,
              updateType: 'Investigation Note',
              message:
                'Applying rate-limiting rules on exam portal gateway and monitoring offending ASN IP blocks.',
              isInternalOnly: true,
              createdAt: new Date(now - 1000 * 60 * 60 * 2),
            }
          );
        }

        if (updatesToInsert.length > 0) {
          await db.insert(incidentUpdates).values(updatesToInsert);
        }
      }

      seededDone = true;
    } catch (err) {
      console.error('FUD-CSIRT seed error:', err);
      seedingPromise = null;
      throw new Error('Failed to initialize FUD-CSIRT Portal data.', { cause: err });
    }
  })();

  return seedingPromise;
}
