import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute } from './shell';

const sh = () => createShell({ 'a.txt': 'alpha\nbeta\ngamma\n', 'big.log': 'x'.repeat(500), 'small.log': 'y', docs: { 'n.md': 'hello world' } }, 'powershell');
const run = (s: ReturnType<typeof sh>, line: string) => execute(s, line);
const out = (s: ReturnType<typeof sh>, line: string) => run(s, line).output;

test('variables, arithmetic, strings and interpolation', () => {
  const s = sh();
  assert.equal(out(s, '$x = 5'), '');
  assert.equal(out(s, '$x'), '5');
  assert.equal(out(s, '$x * 2 + 1'), '11');
  assert.equal(out(s, '$name = "Ann"; "Hello $name!"'), 'Hello Ann!');
  assert.equal(out(s, '"Total: $($x * 3)"'), 'Total: 15');
  assert.equal(out(s, "'no $interp'"), 'no $interp');
  assert.equal(out(s, '$x += 10; $x'), '15');
  assert.equal(out(s, '$x++; $x'), '16');
  assert.equal(out(s, '"abc".ToUpper()'), 'ABC');
  assert.equal(out(s, '"a,b,c".Split(",").Count'), '3');
  assert.equal(out(s, '10 / 4'), '2.5');
  assert.equal(out(s, '[math]::Round(2.567, 1)'), '2.6');
  assert.equal(out(s, '[int]"42" + 1'), '43');
  assert.equal(out(s, '$arr = 1,2,3; $arr.Count'), '3');
  assert.equal(out(s, '$arr[0] + $arr[-1]'), '4');
  assert.equal(out(s, '$arr += 4; $arr -join "-"'), '1-2-3-4');
  assert.match(run(s, '1 / 0').output, /divide by zero/);
  assert.equal(run(s, '1 / 0').ok, false);
});

test('comparison, if/elseif/else, logical operators, -like and -match', () => {
  const s = sh();
  assert.equal(out(s, '5 -gt 3'), 'True');
  assert.equal(out(s, '"abc" -eq "ABC"'), 'True');
  assert.equal(out(s, '"hello.txt" -like "*.txt"'), 'True');
  assert.equal(out(s, '"abc123" -match "\\d+"'), 'True');
  assert.equal(out(s, '(1 -lt 2) -and (3 -gt 4)'), 'False');
  assert.equal(out(s, '-not $false'), 'True');
  assert.equal(out(s, '$n = 7; if ($n -gt 10) { "big" } elseif ($n -gt 5) { "medium" } else { "small" }'), 'medium');
  assert.equal(out(s, '$n = 2; if ($n -gt 10) { "big" } else { "small" }'), 'small');
  assert.equal(out(s, '"a","b","c" -contains "b"'), 'True');
  assert.equal(out(s, '"2026-12-07" -replace "-", "/"'), '2026/12/07');
});

test('loops, ranges, functions and multi-line input', () => {
  const s = sh();
  assert.equal(out(s, 'foreach ($i in 1..3) { $i * 2 }'), '2\n4\n6');
  assert.equal(out(s, 'for ($i = 0; $i -lt 3; $i++) { "n$i" }'), 'n0\nn1\nn2');
  assert.equal(out(s, '$i = 0; while ($i -lt 3) { $i++ }; $i'), '3');
  assert.equal(out(s, '1..10 | ForEach-Object { if ($_ % 2 -eq 0) { $_ } }'), '2\n4\n6\n8\n10');
  assert.equal(out(s, 'foreach ($i in 1..10) { if ($i -eq 3) { break }; $i }'), '1\n2');
  const first = run(s, 'function Add($a, $b) {');
  assert.equal(first.more, true);
  run(s, '  return $a + $b');
  const done = run(s, '}');
  assert.equal(done.ok, true);
  assert.equal(out(s, 'Add 2 3'), '5');
  assert.equal(out(s, '"Sum is $(Add 10 5)"'), 'Sum is 15');
  assert.match(run(s, 'while ($true) { $x = 1 }').output, /step limit/);
});

test('object pipeline: Where-Object, ForEach-Object, Select-Object, Sort-Object, Measure-Object', () => {
  const s = sh();
  assert.equal(out(s, 'Get-ChildItem *.log | Where-Object { $_.Length -gt 100 } | ForEach-Object { $_.Name }'), 'big.log');
  assert.equal(out(s, '(Get-ChildItem).Count'), '4');
  assert.equal(out(s, 'Get-ChildItem | Where-Object { -not $_.PSIsContainer } | Sort-Object Length -Descending | Select-Object -First 1 -ExpandProperty Name'), 'big.log');
  assert.equal(out(s, 'Get-Content a.txt | Where-Object { $_ -like "*a" }'), 'alpha\nbeta\ngamma');
  assert.equal(out(s, 'Get-Content a.txt | ForEach-Object { $_.ToUpper() }'), 'ALPHA\nBETA\nGAMMA');
  assert.equal(out(s, '(Get-Content a.txt).Count'), '3');
  assert.equal(out(s, '1..5 | Measure-Object -Sum | Select-Object -ExpandProperty Sum'), '15');
  assert.equal(out(s, '1..4 | Where-Object { $_ -gt 2 }'), '3\n4');
  assert.equal(out(s, '1..4 | % { $_ * $_ }'), '1\n4\n9\n16');
  assert.equal(out(s, '5,3,9 | Sort-Object'), '3\n5\n9');
  assert.equal(out(s, '5,3,9 | Sort-Object -Descending | Select-Object -First 2'), '9\n5');
  assert.match(out(s, 'Get-ChildItem *.log | Select-Object Name, Length'), /Name\s+Length\n-+\s+-+\nbig\.log\s+500/);
  assert.equal(out(s, '$p = @{Name="Ann"; Age=30}; $p.Name'), 'Ann');
  assert.equal(out(s, '"a","b","a" | Group-Object | ForEach-Object { "$($_.Name)=$($_.Count)" }'), 'a=2\nb=1');
  assert.equal(out(s, '$files = Get-ChildItem *.log; $files.Count'), '2');
});

test('plain cmdlets still work, unknown ones fail like PowerShell', () => {
  const s = sh();
  assert.match(out(s, 'Get-ChildItem'), /a\.txt/);
  assert.equal(out(s, 'Get-Content a.txt | Select-String beta'), 'beta');
  assert.match(run(s, '$x = Nope-Cmd').output, /is not recognized/);
  assert.equal(run(s, 'Write-Host "hi $env:USERNAME"').output.length > 0, true);
  const open = run(s, 'if ($true) {');
  assert.equal(open.more, true);
  execute(s, '\x03');
  assert.equal(s.session, undefined);
});
