import { validateRepo } from '../validate.ts';

const result = validateRepo(process.cwd());

if (result.ok) {
  console.log(`validated ${result.items} items`);
} else {
  for (const problem of result.problems) {
    console.error(`- ${problem}`);
  }
  console.error(`\n${result.problems.length} problem(s) in ${result.items} items`);
  process.exitCode = 1;
}
