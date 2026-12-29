import { ASSESSMENT_M12 } from '../../platform/data/assessmentsM9to13';
import type { CourseModule } from '../../platform/types/platform';

export const MODULE_12: CourseModule = {
  moduleId: 'module-12',
  number: '12',
  title: 'IoT Cybersecurity',
  shortTitle: 'IoT Security',
  description:
    'Defend connected devices inside a strictly isolated educational sandbox covering certificate-based device authentication, TLS encryption, firmware integrity signing, RBAC access control, safe OTA rollbacks, and defensive SOC alert triage.',
  duration: '6 Days',
  level: 'Advanced',
  lessons: [
    {
      lessonId: 'm12-l1',
      moduleId: 'module-12',
      number: '01',
      title: 'Device Authentication',
      duration: '40 min',
      summary:
        'Manage an isolated device identity registry verifying certificate fingerprints, enrollment tokens, TLS mutual-auth policies, and instant credential revocation (CRL).',
      learningObjectives: [
        'Explain why every IoT node needs a unique cryptographic identity instead of shared passwords.',
        'Enroll, authenticate, and revoke devices inside a simulated Certificate Authority registry.',
        'Observe how unauthorized or revoked devices are rejected at the gateway boundary.',
      ],
      learningMission: 'Attempt authentication with an unauthorized rogue device, confirm rejection, then revoke a compromised token and verify CRL blocking.',
      realWorldApplications: ['X.509 mTLS fleet onboarding', 'Hardware secure elements (ATECC608)', 'Smart utility meter provisioning'],
      commonMistakes: ['Flashing the same static API key across 10,000 units', 'Leaving test credentials active in production firmware'],
      contentSections: [
        {
          heading: 'Strong Identity at the Edge',
          body: 'Unique device certificates and hardware key vaults prevent one stolen credential from compromising an entire IoT fleet.',
        },
      ],
      componentReferences: ['secure_element_atecc', 'cert_authority_node', 'hsm_key_vault'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Verify unauthorized device rejection and certificate revocation.',
      xpReward: 0,
    },
    {
      lessonId: 'm12-l2',
      moduleId: 'module-12',
      number: '02',
      title: 'Secure Communication',
      duration: '40 min',
      summary:
        'Compare plaintext HTTP/MQTT packets against TLS 1.3 encrypted frames inside an educational wire inspector, verifying how transport encryption protects confidentiality and integrity.',
      learningObjectives: [
        'Identify sensitive fields exposed inside plaintext telemetry streams.',
        'Describe the defensive roles of TLS confidentiality, integrity, and server authentication.',
        'Enforce a strict TLS-only gateway firewall policy blocking unencrypted clients.',
      ],
      learningMission: 'Inspect a plaintext telemetry packet, switch the channel to TLS 1.3, and enable strict policy enforcement to block unencrypted nodes.',
      realWorldApplications: ['MQTTS (port 8883)', 'HTTPS REST APIs', 'Zero-trust OT firewall segments'],
      commonMistakes: ['Disabling TLS certificate verification (`setInsecure()`) in production', 'Sending credentials over plain port 1883/80'],
      contentSections: [
        {
          heading: 'Transport Layer Security in Practice',
          body: 'TLS prevents passive eavesdropping and active packet tampering between edge microcontrollers and cloud brokers.',
        },
      ],
      componentReferences: ['tls_firewall_gw', 'cert_authority_node', 'cloud_server'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm12-lab-01',
      knowledgeChecks: [],
      completionCriteria: 'Compare plaintext vs TLS frames and enforce a TLS-only firewall rule.',
      xpReward: 0,
    },
    {
      lessonId: 'm12-l3',
      moduleId: 'module-12',
      number: '03',
      title: 'Firmware Security',
      duration: '45 min',
      summary:
        'Verify deterministic firmware integrity digests and CareerPluse CA signatures before staging updates, toggling payload tampering to observe immediate rejection.',
      learningObjectives: [
        'Explain cryptographic signing and manifest hash verification.',
        'Detect tampered firmware images whose computed digest diverges from the signed manifest.',
        'Verify signer trust against the root Certificate Authority.',
      ],
      learningMission: 'Verify a genuine signed firmware package, toggle payload tampering to simulate corruption/modification, and confirm automatic rejection.',
      realWorldApplications: ['Secure Boot hardware chains', 'Signed ESP32 app partitions', 'Medical device firmware audits'],
      commonMistakes: ['Checking only a file CRC without verifying a cryptographic signature', 'Storing signing private keys inside source repositories'],
      contentSections: [
        {
          heading: 'Cryptographic Integrity & Secure Boot',
          body: 'Before executing new code, bootloaders compare computed firmware digests against trusted CA-signed manifests to reject unauthorized modifications.',
        },
      ],
      componentReferences: ['ota_update_server', 'secure_element_atecc', 'hsm_key_vault'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Verify a valid firmware signature and reject a tampered image.',
      xpReward: 0,
    },
    {
      lessonId: 'm12-l4',
      moduleId: 'module-12',
      number: '04',
      title: 'Access Control',
      duration: '40 min',
      summary:
        'Configure least-privilege Role-Based Access Control (RBAC) permissions across Sensor, Gateway, Operator, and Admin roles to eliminate unnecessary privileges.',
      learningObjectives: [
        'Apply the Principle of Least Privilege across IoT device and user roles.',
        'Audit which roles can read telemetry, toggle actuators, push OTA updates, or revoke keys.',
        'Detect over-permissioned sensor credentials.',
      ],
      learningMission: 'Audit the RBAC matrix, remove excessive OTA/Admin rights from the Sensor role, and test simulated permission checks.',
      realWorldApplications: ['Cloud IAM policies', 'Broker topic ACLs', 'Segmented factory operator consoles'],
      commonMistakes: ['Granting every sensor read/write access to all sibling device topics', 'Sharing one Admin login across a team'],
      contentSections: [
        {
          heading: 'Least-Privilege RBAC Discipline',
          body: 'Scoping permissions tightly limits blast radius if any single device or operator token is ever misplaced.',
        },
      ],
      componentReferences: ['hsm_key_vault', 'tls_firewall_gw', 'cert_authority_node'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm12-lab-02',
      knowledgeChecks: [],
      completionCriteria: 'Audit and enforce least-privilege RBAC rules.',
      xpReward: 0,
    },
    {
      lessonId: 'm12-l5',
      moduleId: 'module-12',
      number: '05',
      title: 'Secure OTA Update Simulation',
      duration: '40 min',
      summary:
        'Stage signed Over-The-Air firmware rollouts across A/B partitions with canary validation, health checks, and automatic rollback if a boot test fails.',
      learningObjectives: [
        'Describe dual-bank (A/B) OTA partitions that prevent bricked remote devices.',
        'Execute staged canary deployment before updating an entire fleet.',
        'Trigger deterministic rollback to the last known-good version on failed health check.',
      ],
      learningMission: 'Deploy signed firmware v2.1.0 to the canary ring, simulate a failed health check, and observe automatic rollback to v2.0.4.',
      realWorldApplications: ['Connected vehicle OTA updates', 'Remote solar micro-inverter patching', 'Smart thermostat rollouts'],
      commonMistakes: ['Updating 100% of field devices simultaneously without a canary group', 'Overwriting the sole flash slot with no fallback partition'],
      contentSections: [
        {
          heading: 'Resilient A/B OTA Rollouts',
          body: 'Dual partitions paired with post-boot health attestations keep remote hardware recoverable even if power drops mid-flash.',
        },
      ],
      componentReferences: ['ota_update_server', 'esp32_devkit', 'secure_element_atecc'],
      interactiveDemoType: 'ohms_law',
      knowledgeChecks: [],
      completionCriteria: 'Verify canary rollout and rollback recovery on failed update check.',
      xpReward: 0,
    },
    {
      lessonId: 'm12-l6',
      moduleId: 'module-12',
      number: '06',
      title: 'IoT Threat Detection & Defense',
      duration: '40 min',
      summary:
        'Triage synthetic defensive SIEM alerts (unauthorized device, firmware tamper, plaintext traffic, credential abuse) and apply safe containment actions inside an isolated lab.',
      learningObjectives: [
        'Prioritize security alerts by severity (LOW, MEDIUM, HIGH, CRITICAL).',
        'Execute defensive containment actions: Isolate, Revoke Credential, Block Plaintext, or Escalate.',
        'Maintain clear incident resolution audit notes.',
      ],
      learningMission: 'Triage all synthetic security alerts, isolate the anomalous device, revoke its compromised token, and mark incidents resolved.',
      realWorldApplications: ['Enterprise IoT SIEM SOC desks', 'OT network anomaly monitoring', 'Incident response playbooks'],
      commonMistakes: ['Ignoring repeated low-severity unauthorized auth attempts', 'Deleting alerts without recording containment actions'],
      contentSections: [
        {
          heading: 'Defensive Monitoring & Containment',
          body: 'Fast detection paired with deterministic isolation limits impact while preserving forensic audit logs for root-cause review.',
        },
      ],
      componentReferences: ['siem_monitor_node', 'tls_firewall_gw', 'cert_authority_node'],
      interactiveDemoType: 'signal_pwm',
      associatedPracticalId: 'm12-lab-03',
      knowledgeChecks: [],
      completionCriteria: 'Triage and resolve synthetic security alerts with containment actions.',
      xpReward: 0,
    },
  ],
  practicalActivities: [
    {
      practicalId: 'm12-lab-01',
      moduleId: 'module-12',
      lessonId: 'm12-l2',
      number: 'Lab 01',
      title: 'Reject an Unauthorized Virtual Device',
      duration: '25 min',
      objective: 'Wire a Certificate Authority Node, TLS Firewall Gateway, and Secure Element to enforce mutual auth and reject unauthenticated devices.',
      availableInventory: ['esp32_devkit', 'secure_element_atecc', 'cert_authority_node', 'tls_firewall_gw', 'hsm_key_vault', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'ca-m12l1', typeId: 'cert_authority_node', label: 'Root CA Node', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'fw-m12l1', typeId: 'tls_firewall_gw', label: 'TLS Firewall', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 12.1 — Defensive mTLS Device Authorization Gate
void setup() {
  Serial.begin(115200);
  Serial.println("TLS FIREWALL READY -> Require cert + TLS 1.3");
}

void loop() {
  bool certValid = false;
  if (!certValid) {
    Serial.println("DENY dev=rogue-99 reason=Not enrolled in CA registry");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm12l1-s1',
          title: 'Add Secure Element or HSM Key Vault',
          instruction: 'Place a Secure Element ATECC or HSM Key Vault alongside the CA and TLS Firewall.',
          nexoLine: 'Hardware key storage prevents secret extraction from cloned firmware dumps.',
          highlightInventoryId: 'secure_element_atecc',
          targetTypeId: 'secure_element_atecc',
          checkArg: 'secure_element_atecc',
          acceptTypes: ['secure_element_atecc', 'hsm_key_vault'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Secure identity hardware ready!',
          mistakeHint: 'Add Secure Element ATECC from IoT Cybersecurity.',
        },
        {
          id: 'm12l1-s2',
          title: 'Wire Trust Boundary Links (≥2)',
          instruction: 'Connect at least two wires between CA, firewall gateway, and secure element.',
          nexoLine: 'Model your isolated trust zone cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'Trust links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm12l1-s3',
          title: 'Run Auth Check & Test Rejection',
          instruction: 'Run the sketch and verify device rejection inside the Security Ops Console.',
          nexoLine: 'Toggle TLS enforcement ON to confirm plaintext devices are blocked automatically.',
          checkType: 'code_ran',
          successLine: 'Unauthorized device rejection verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Revoke an enrolled device token in the Security Ops Console to test CRL blocking.'],
      simulationRules: ['Requires CA Node, TLS Firewall, ≥2 wires, and active auth firmware run.'],
      validationCriteria: [{ id: 'v-m12l1', label: 'Device rejection verified', checkKey: 'm12-lab-01' }],
      skills: ['mTLS Authentication', 'Certificate Authority', 'Zero-Trust Gateways'],
      xpReward: 0,
    },
    {
      practicalId: 'm12-lab-02',
      moduleId: 'module-12',
      lessonId: 'm12-l4',
      number: 'Lab 02',
      title: 'Validate Simulated Update Integrity',
      duration: '25 min',
      objective: 'Wire an OTA Update Server, HSM Key Vault, and Secure Element to verify cryptographic digests and block tampered firmware packages.',
      availableInventory: ['esp32_devkit', 'ota_update_server', 'hsm_key_vault', 'secure_element_atecc', 'cert_authority_node', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'ota-m12l2', typeId: 'ota_update_server', label: 'OTA Server', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'hsm-m12l2', typeId: 'hsm_key_vault', label: 'HSM Key Vault', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 12.2 — Firmware Integrity & Signed OTA Check
void setup() {
  Serial.begin(115200);
  Serial.println("SECURE BOOT READY -> Verify CA signature before flash");
}

void loop() {
  bool sigOk = true;
  if (sigOk) {
    Serial.println("OTA VERIFY: digest match -> SAFE TO STAGE v2.1.0");
  }
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm12l2-s1',
          title: 'Add Secure Element Verification Node',
          instruction: 'Place a Secure Element ATECC or Certificate Authority Node to anchor signature checks.',
          nexoLine: 'Signatures only matter when verified against an immutable root trust anchor.',
          highlightInventoryId: 'secure_element_atecc',
          targetTypeId: 'secure_element_atecc',
          checkArg: 'secure_element_atecc',
          acceptTypes: ['secure_element_atecc', 'cert_authority_node'],
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'Verification anchor placed!',
          mistakeHint: 'Add Secure Element ATECC from Inventory.',
        },
        {
          id: 'm12l2-s2',
          title: 'Wire Signing Pipeline (≥2)',
          instruction: 'Connect at least two wires between OTA server, HSM vault, and secure element.',
          nexoLine: 'Link the signing and verification workflow cleanly.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'OTA signing links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm12l2-s3',
          title: 'Run & Test Tamper Rejection',
          instruction: 'Run your code and toggle Tamper Mode inside the Security Ops Console OTA tab.',
          nexoLine: 'Confirm modified payload bytes fail digest comparison immediately.',
          checkType: 'code_ran',
          successLine: 'Update integrity validation verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['Test deploying an image signed by an untrusted CA to observe rejection.'],
      simulationRules: ['Requires OTA Server, HSM Key Vault, ≥2 wires, and active run.'],
      validationCriteria: [{ id: 'v-m12l2', label: 'Firmware integrity verified', checkKey: 'm12-lab-02' }],
      skills: ['Code Signing', 'Digest Integrity', 'A/B OTA Rollback'],
      xpReward: 0,
    },
    {
      practicalId: 'm12-lab-03',
      moduleId: 'module-12',
      lessonId: 'm12-l6',
      number: 'Lab 03',
      title: 'Respond to Synthetic Security Alerts',
      duration: '25 min',
      objective: 'Integrate a SIEM Monitor Node, TLS Firewall Gateway, and CA Node to triage synthetic security incidents and execute containment actions.',
      availableInventory: ['siem_monitor_node', 'tls_firewall_gw', 'cert_authority_node', 'ota_update_server', 'alert_notifier', 'wire_mm', 'wire_mf'],
      initialScene: {
        mcuType: 'esp32_devkit',
        components: [
          { instanceId: 'siem-m12l3', typeId: 'siem_monitor_node', label: 'SIEM Monitor', position: [-2.2, 0, 0], rotationY: 0 },
          { instanceId: 'fw-m12l3', typeId: 'tls_firewall_gw', label: 'TLS Firewall', position: [1.8, 0, 0], rotationY: 0 },
        ],
        wires: [],
      },
      requiresCode: true,
      defaultCode: `// Lab 12.3 — Defensive SIEM Alert Response
void setup() {
  Serial.begin(115200);
  Serial.println("SIEM SOC MONITOR ARMED -> synthetic alert feed active");
}

void loop() {
  Serial.println("ALERT [HIGH] dev=node-ext category=PLAINTEXT_TRAFFIC -> ACTION=ISOLATE");
  delay(1200);
}`,
      guidedSteps: [
        {
          id: 'm12l3-s1',
          title: 'Add Certificate Authority Node',
          instruction: 'Place a Certificate Authority Node to support rapid token revocation during triage.',
          nexoLine: 'Containment requires instant authority to revoke compromised credentials.',
          highlightInventoryId: 'cert_authority_node',
          targetTypeId: 'cert_authority_node',
          cameraPreset: 'overview',
          checkType: 'component_placed',
          minCount: 1,
          successLine: 'CA revocation authority ready!',
          mistakeHint: 'Add Certificate Authority Node from Inventory.',
        },
        {
          id: 'm12l3-s2',
          title: 'Wire SOC Monitoring Links (≥2)',
          instruction: 'Add at least two clean connections linking SIEM monitor, firewall, and CA.',
          nexoLine: 'Ensure defensive telemetry paths stay connected.',
          checkType: 'wire_count',
          checkArg: 2,
          successLine: 'SOC links wired.',
          mistakeHint: 'Add at least 2 jumper wires.',
        },
        {
          id: 'm12l3-s3',
          title: 'Run & Resolve Synthetic Alerts',
          instruction: 'Run your code and resolve alerts with defensive actions in the Security Ops Console.',
          nexoLine: 'Isolate or revoke offending virtual devices and verify every alert logs the action taken.',
          checkType: 'code_ran',
          successLine: 'Defensive SIEM response verified!',
          mistakeHint: 'Click Compile & Run.',
        },
      ],
      freeBuildNotes: ['All alerts inside CareerPluse are strictly synthetic and isolated for safe training.'],
      simulationRules: ['Requires SIEM Monitor, TLS Firewall, CA Node, ≥2 wires, and active run.'],
      validationCriteria: [{ id: 'v-m12l3', label: 'SIEM incident triage verified', checkKey: 'm12-lab-03' }],
      skills: ['SIEM Triage', 'Incident Containment', 'Defensive Security'],
      xpReward: 0,
    },
  ],
  assessment: ASSESSMENT_M12,
  miniProject: {
    projectId: 'm12-project',
    moduleId: 'module-12',
    title: 'Secure a Virtual IoT Network',
    subtitle: 'Harden an isolated multi-device IoT network with CA authentication, TLS-only enforcement, signed OTA verification, RBAC policies, and SIEM incident response.',
    projectBrief:
      'Audit and harden a simulated corporate sensor network inside a strictly safe, isolated sandbox. Enforce mutual TLS, revoke unauthorized devices, verify signed firmware updates with rollback testing, and resolve every synthetic SIEM security alert.',
    problemStatement:
      'A smart office deployed IoT sensors quickly with plaintext traffic, missing firmware signing, and unmonitored credentials. Design and execute a defensive hardening plan verifying identity, encryption, integrity, least privilege, and alert triage.',
    realWorldApplication:
      'Mirrors real-world IoT security architecture aligned with NIST IoT baseline guidance, IEC 62443 industrial segmentation, and zero-trust fleet operations.',
    suggestedArchitecture: [
      'Identity Layer: Certificate Authority Node + Secure Element ATECC + HSM Key Vault',
      'Transport Layer: TLS Firewall Gateway enforcing TLS 1.3-only policy',
      'Update Layer: OTA Update Server verifying signed manifests with A/B rollback',
      'Operations Layer: SIEM Monitor Node triaging and logging defensive containment actions',
    ],
    availableInventory: [
      'esp32_devkit',
      'secure_element_atecc',
      'tls_firewall_gw',
      'cert_authority_node',
      'ota_update_server',
      'siem_monitor_node',
      'hsm_key_vault',
      'iot_gateway',
      'cloud_server',
      'alert_notifier',
      'wire_mm',
      'wire_mf',
      'wire_ff',
    ],
    initialScene: { mcuType: 'esp32_devkit', components: [], wires: [] },
    defaultCode: `// Mini Project 12 — Secure Virtual IoT Network (Defensive Sandbox)
void setup() {
  Serial.begin(115200);
  Serial.println("ZERO-TRUST SANDBOX READY -> mTLS + Signed OTA + SIEM");
}

void loop() {
  Serial.println("SEC_STATUS {\\"tlsEnforced\\":true,\\"otaVerified\\":true,\\"openAlerts\\":0}");
  delay(1200);
}`,
    technicalRequirements: [
      'Place a Certificate Authority Node and TLS Firewall Gateway',
      'Place an OTA Update Server and SIEM Monitor Node',
      'Add a Secure Element ATECC or HSM Key Vault',
      'Connect at least 3 clean security links and verify controls in Security Ops Console',
    ],
    codingRequirements: [
      'Report hardened security posture cleanly in Serial Monitor',
      'Demonstrate unauthorized rejection, tamper rejection, and SIEM resolution in the console',
    ],
    optionalHints: [
      { title: 'Security Inventory', detail: 'Open IoT Cybersecurity in Inventory to add CA, TLS Firewall, OTA Server, SIEM, Secure Element, and HSM Vault.' },
      { title: 'Defensive Scope', detail: 'All cryptographic checks and alerts run purely inside an isolated client-side learning sandbox.' },
    ],
    validationRuleKeys: [{ id: 'm12p-sec', label: 'Hardened IoT network verified', description: 'Place CA, TLS Firewall, OTA Server, SIEM Monitor, and wire ≥3 links.' }],
    guidedSteps: [
      {
        id: 'm12p-s1',
        title: 'Place Certificate Authority Node',
        instruction: 'Add a Root CA Node to issue and revoke unique device identities.',
        nexoLine: 'Strong device identity anchors zero-trust access control.',
        highlightInventoryId: 'cert_authority_node',
        targetTypeId: 'cert_authority_node',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'CA Node ready! Add TLS Firewall Gateway next.',
        mistakeHint: 'Add Certificate Authority Node from Inventory.',
      },
      {
        id: 'm12p-s2',
        title: 'Add TLS Firewall Gateway',
        instruction: 'Place a TLS Firewall Gateway to block unencrypted plaintext traffic.',
        nexoLine: 'Enforcing TLS 1.3 protects telemetry confidentiality and integrity.',
        highlightInventoryId: 'tls_firewall_gw',
        targetTypeId: 'tls_firewall_gw',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'Firewall ready! Add OTA Update Server next.',
        mistakeHint: 'Add TLS Firewall Gateway from Inventory.',
      },
      {
        id: 'm12p-s3',
        title: 'Add OTA Update Server',
        instruction: 'Place an OTA Update Server to deliver verified signed firmware images.',
        nexoLine: 'Tamper detection blocks modified binaries before they ever reach flash.',
        highlightInventoryId: 'ota_update_server',
        targetTypeId: 'ota_update_server',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'OTA Server ready! Add SIEM Monitor Node next.',
        mistakeHint: 'Add OTA Update Server from Inventory.',
      },
      {
        id: 'm12p-s4',
        title: 'Add SIEM Monitor Node',
        instruction: 'Place a SIEM Monitor Node for synthetic threat triage and incident auditing.',
        nexoLine: 'Continuous monitoring ensures unauthorized activity is contained promptly.',
        highlightInventoryId: 'siem_monitor_node',
        targetTypeId: 'siem_monitor_node',
        cameraPreset: 'overview',
        checkType: 'component_placed',
        minCount: 1,
        successLine: 'SIEM Monitor ready! Wire ≥3 clean links next.',
        mistakeHint: 'Add SIEM Monitor Node from Inventory.',
      },
      {
        id: 'm12p-s5',
        title: 'Wire Hardened Network Links (≥3)',
        instruction: 'Connect at least 3 clean wires across your identity, firewall, OTA, and SIEM nodes.',
        nexoLine: 'Confirm zero short circuits across the hardened perimeter.',
        checkType: 'wire_count',
        checkArg: 3,
        successLine: 'Network links complete! Run your firmware next.',
        mistakeHint: 'Add at least 3 jumper wires.',
      },
      {
        id: 'm12p-s6',
        title: 'Verify Hardened Controls',
        instruction: 'Run the code and complete device auth, tamper rejection, and alert triage in the Security Ops Console.',
        nexoLine: 'Confirm zero unresolved critical alerts remain in your isolated SOC.',
        checkType: 'code_ran',
        successLine: 'Secure Virtual IoT Network verified!',
        mistakeHint: 'Click Compile & Run.',
      },
    ],
    milestones: [
      'Enroll trusted devices & revoke rogue tokens',
      'Enforce TLS-only firewall policy',
      'Reject tampered firmware image & test rollback',
      'Audit least-privilege RBAC matrix',
      'Resolve synthetic SIEM incidents & export report',
    ],
    skills: ['mTLS Auth', 'Signed OTA', 'RBAC', 'Defensive SOC Triage'],
    xpReward: 0,
  },
};
