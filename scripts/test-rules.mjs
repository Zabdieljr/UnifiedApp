// Runs the security-rules tests (rules-tests/) against local Firebase emulators.
// On Windows the Firestore/Database emulator JVMs can outlive `emulators:exec`, which blocks the
// next run with "port taken". So we stop leftover emulator JVMs before and after the run. Only
// processes launched from Firebase's emulator cache (~/.cache/firebase/emulators) are matched.
import { spawnSync } from 'node:child_process';

function stopLeftoverEmulators() {
  if (process.platform === 'win32') {
    spawnSync('powershell.exe', ['-NoProfile', '-Command',
      "Get-CimInstance Win32_Process -Filter \"Name='java.exe'\" | " +
      "Where-Object { $_.CommandLine -like '*\\.cache\\firebase\\emulators\\*' } | " +
      'ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }'],
      { stdio: 'ignore' });
  } else {
    spawnSync('pkill', ['-f', '.cache/firebase/emulators/'], { stdio: 'ignore' });
  }
}

stopLeftoverEmulators();
const result = spawnSync(
  'firebase emulators:exec --only firestore,database,storage --project demo-beza-rules ' +
    '"vitest run --config vitest.rules.config.mts"',
  { stdio: 'inherit', shell: true },
);
stopLeftoverEmulators();
process.exit(result.status ?? 1);
