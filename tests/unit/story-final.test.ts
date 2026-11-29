import { describe, expect, it } from 'vitest';
import { EVIDENCE } from '../../src/data/cases/silver-whistle/evidence';
import { OPENING_CG, OPENING_DIALOGUE } from '../../src/data/cases/silver-whistle/dialogues';
import { HYPOTHESES } from '../../src/data/cases/silver-whistle/relations';
import { LOCAL_REASONING } from '../../src/core/state/investigation';
import { initialGameState } from '../../src/core/state/gameState';
import { completeDialogueLine } from '../../src/systems/dialogue/dialogue';
import {
  ACCUSATION_EVIDENCE_GROUPS,
  ARRIVAL_DIALOGUE,
  CASE_CLOSURE,
  FINAL_INTERACTABLES,
  FINAL_REASONING,
  FINAL_SCENES,
  NIGHT_WATCH_PLANS,
} from '../../src/data/cases/silver-whistle/storyFinal';

describe('final story baseline',()=>{
 it('defines the complete E01-E21 evidence inventory',()=>{
  const ids=Object.values(EVIDENCE).map(item=>item.id).sort();
  expect(ids).toEqual(Array.from({length:21},(_,index)=>`E${String(index+1).padStart(2,'0')}`));
 });

 it('marks the two script gaps as provisional instead of silently inventing canon',()=>{
  expect(EVIDENCE.E17.provisional).toBe(true);
  expect(EVIDENCE.E21.provisional).toBe(true);
  expect(EVIDENCE.E17.name).toBe('旧封存药杯');
  expect(EVIDENCE.E21.name).toBe('对照检验报告');
 });

 it('keeps only the three existing rooms playable and lists art needs for the rest',()=>{
  expect(FINAL_SCENES).toHaveLength(8);
  expect(FINAL_SCENES.filter(scene=>scene.status==='playable').map(scene=>scene.id)).toEqual(['221b','hall','lydia-room']);
  for(const scene of FINAL_SCENES.filter(scene=>scene.status==='awaiting-art')){
   expect(scene.artNeeds.length,scene.id).toBeGreaterThan(0);
  }
 });

 it('references only defined evidence from scenes, reasoning and accusation groups',()=>{
  const defined=new Set(Object.keys(EVIDENCE));
  for(const scene of FINAL_SCENES)for(const id of scene.evidence)expect(defined.has(id),`${scene.id} ${id}`).toBe(true);
  for(const question of FINAL_REASONING)for(const id of question.evidence)expect(defined.has(id),`${question.id} ${id}`).toBe(true);
  for(const group of Object.values(ACCUSATION_EVIDENCE_GROUPS))for(const id of group)expect(defined.has(id),id).toBe(true);
 });

 it('keeps the final five reasoning questions and three night-watch routes',()=>{
  expect(FINAL_REASONING.map(question=>question.id)).toEqual(['entry','misdirection','marriage','ribbon','culprit']);
  expect(NIGHT_WATCH_PLANS.map(plan=>plan.id)).toEqual(['A','B','C']);
  expect(CASE_CLOSURE.culprit).toBe('玛莎·里德');
 });

 it('uses the final opening text and plays the CG before the first line',()=>{
  expect(OPENING_DIALOGUE).toHaveLength(9);
  expect(OPENING_CG.status).toBe('ready');
  expect(OPENING_CG.video.mp4).toBe('/assets/video/opening-cg.mp4');
  expect(OPENING_CG.skippable).toBe(true);
  expect(OPENING_CG.insertBefore).toBe(OPENING_DIALOGUE[0].id);
  expect(OPENING_DIALOGUE[0].speaker).toBe('艾琳·维尔');
  expect(OPENING_DIALOGUE.find(line=>line.id==='opening-decision')?.effect).toEqual({kind:'evidence',id:'E01'});
  expect(OPENING_DIALOGUE.find(line=>line.id==='opening-evidence-handover')?.effect).toEqual({kind:'evidence',id:'E02'});
  expect(OPENING_DIALOGUE.map(line=>line.text).join('')).not.toContain('动物标本');
  expect(OPENING_DIALOGUE.map(line=>line.text).join('')).toContain('没碰那瓶药');
 });

 it('awards E03 when the manor-arrival dialogue completes',()=>{
  expect(ARRIVAL_DIALOGUE).toHaveLength(6);
  expect(ARRIVAL_DIALOGUE.at(-1)?.effect).toEqual({kind:'evidence',id:'E03'});
  const filed=completeDialogueLine(ARRIVAL_DIALOGUE.at(-1)!,initialGameState());
  expect(filed.discoveredEvidence).toContain('E03');
 });

 it('defines the twelve planned investigation points for the art-pending rooms',()=>{
  expect(FINAL_INTERACTABLES).toHaveLength(12);
  expect(new Set(FINAL_INTERACTABLES.map(item=>item.id)).size).toBe(FINAL_INTERACTABLES.length);
  const evidenceIds=new Set(Object.keys(EVIDENCE));
  const sceneIds=new Set(FINAL_SCENES.map(scene=>scene.id));
  for(const item of FINAL_INTERACTABLES){
   expect(evidenceIds.has(item.evidenceId),item.id).toBe(true);
   expect(sceneIds.has(item.scene),item.id).toBe(true);
   for(const required of item.requires??[])expect(evidenceIds.has(required),`${item.id} ${required}`).toBe(true);
  }
  expect(FINAL_INTERACTABLES.filter(item=>item.interaction==='test-whistle').map(item=>item.evidenceId)).toEqual(['E18']);
  expect(FINAL_INTERACTABLES.filter(item=>item.interaction==='select-receipts').map(item=>item.evidenceId)).toEqual(['E15']);
 });

 it('offers the three local locked-room options from the final script',()=>{
  expect(LOCAL_REASONING.options).toHaveLength(3);
  expect(LOCAL_REASONING.options.map(option=>option.id)).toEqual(['A','B','C']);
  const targets=new Set(HYPOTHESES.map(hypothesis=>hypothesis.id));
  for(const option of LOCAL_REASONING.options)expect(targets.has(option.targetId),option.targetId).toBe(true);
 });

 it('drops the old ribbon-on-rope and medicine-cup details from the playable slice',()=>{
  expect(EVIDENCE.E09.description).not.toContain('织带');
  expect(EVIDENCE.E10.name).toBe('床头旧照片');
  expect(EVIDENCE.E10.description).not.toContain('药杯');
  expect(EVIDENCE.E02.description).toContain('没有服用');
 });
});
