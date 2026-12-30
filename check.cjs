'use strict';
// 只覆盖 examples.json 中两组 50 级单打条件。没有联网、登录或安装依赖。
const assert = require('node:assert/strict');
const data = require('./examples.json');
const {floor} = Math;
const dmg = data.damage, sp = data.speed;

// 本例的修正恰在 .5 时向下舍入。用整数分子与分母保留精度。
const nearest = (n, d) => floor((2*n + d - 1) / (2*d));
function damage(item, hp) {
  if (!Number.isInteger(hp) || hp < 1 || hp > dmg.defender.hp) throw RangeError('班基拉斯当前 HP 应为 1 至 207 的整数');
  const band = item === '讲究头带';
  if (!band && item !== '生命宝珠') throw Error('未覆盖此道具');
  const attack = band ? nearest(dmg.attacker.attack * 3, 2) : dmg.attacker.attack;
  const base = floor((floor(data.level * 2 / 5) + 2) * dmg.power * attack / (dmg.defender.defense * 50)) + 2;
  const rolls = Array.from({length:16}, (_,i) => {
    const roll = floor(base * (85 + i) / 100);
    const hit = nearest(roll * 3, 2) * 2; // 地面本系，克制岩石
    return band ? hit : nearest(hit * 5324, 4096);
  });
  return {rolls, ko: rolls.filter(x=>x>=hp).length};
}

function speed(nature, points) {
  if (!Number.isInteger(points) || points<0 || points>32) throw RangeError('速度能力点应为 0 至 32 的整数');
  if (!['开朗','固执'].includes(nature)) throw Error('本例只比较开朗、固执');
  const raw = floor((140+points) * (nature === '开朗' ? 11 : 10) / 10);
  const final = floor(raw * 3 / 2);
  const left = floor((162 + sp.left.speedPoints) * 11 / 10);
  return {raw, final, left, first: final === left ? '同速' : final > left ? sp.right.name : sp.left.name};
}

function verify() {
  for (const r of dmg.cases) assert.deepEqual(damage(r.item,207).rolls,r.rolls);
  assert.equal(damage('生命宝珠',207).ko,15);
  assert.equal(damage('生命宝珠',205).ko,16);
  assert.equal(damage('讲究头带',207).ko,16);
  for (const r of sp.cases) {
    const s=speed(r.nature,r.points);
    assert.deepEqual([s.raw,s.final,s.left],[r.raw,r.final,sp.left.speed]);
  }
  assert.equal(speed('固执',2).first,'同速');
  assert.equal(speed('固执',3).first,'大狃拉');
  assert.throws(()=>damage('生命宝珠',208),RangeError);
  assert.throws(()=>speed('固执',33),RangeError);
}

if (require.main === module) {
  verify();
  const [hp='207',points='3',nature='固执']=process.argv.slice(2);
  const s=speed(nature,Number(points));
  for (const {item} of dmg.cases) {
    const r=damage(item,Number(hp));
    console.log(item+' · 对手 '+hp+' HP · 命中后 '+r.ko+'/16 档击倒 · '+(100*r.ko/16).toFixed(1)+'%');
    console.log(r.rolls.join(' '));
  }
  console.log('多龙巴鲁托 '+s.left+' 对 '+nature+'大狃拉 '+s.raw+' × 1.5 → '+s.final+' · '+s.first+(s.first==='同速'?'':'先手'));
}
module.exports={damage,speed,verify};
