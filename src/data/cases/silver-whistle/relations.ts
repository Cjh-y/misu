import { HYPOTHESIS_IDS } from '../../../core/ids';
export interface HypothesisRule { id: string; title: string; statement: string }
export const HYPOTHESES: HypothesisRule[] = [
  { id:HYPOTHESIS_IDS.ANIMAL_THROUGH_VENT, title:'动物穿过通气孔', statement:'某种动物通过通气孔进入房间，并利用铃绳靠近床铺。' },
  { id:HYPOTHESIS_IDS.PREEXISTING_DANGER, title:'危险预先带入', statement:'危险在房门锁上之前，已经由日常物品带入房间。' },
  { id:HYPOTHESIS_IDS.SOUND_THROUGH_VENT, title:'声音经通气孔传递', statement:'孔道可以传递声音，但不一定是危险进入房间的路径。' },
  { id:HYPOTHESIS_IDS.STAGED_APPARATUS, title:'近期布置假铃绳', statement:'有人近期添加假铃绳，试图把注意力引向通气孔。' },
  { id:HYPOTHESIS_IDS.DRUG_IN_MEDICINE, title:'有害成分随药进入', statement:'有害成分被加入睡前药，在房门锁上前随托盘进入房间。' },
  { id:HYPOTHESIS_IDS.PRENUPTIAL_AUDIT, title:'婚前清算揭露报账', statement:'婚前清算会揭露庄园账簿中的重复报账。' },
  { id:HYPOTHESIS_IDS.MARTHA_BOTH_CASES, title:'管家与两案有关', statement:'玛莎同时掌握旧案与今夜的送药、账目和现场布置。' },
  { id:HYPOTHESIS_IDS.INHERITANCE_MOTIVE, title:'继父将失去年金', statement:'继父会因继女结婚而失去大半生活年金。' },
  { id:HYPOTHESIS_IDS.REPAIR_PRETEXT, title:'维修只是搬房借口', statement:'“墙体危险”只是让艾琳搬回莉迪亚旧房的借口。' },
  { id:HYPOTHESIS_IDS.SNAKE_AS_RIBBON, title:'蛇被误认成发带', statement:'蛇的斑纹与发带相似，使莉迪亚在恐惧中把蛇误认成发带。' },
  { id:HYPOTHESIS_IDS.WHISTLE_KILLS, title:'哨声本身致死', statement:'银哨声本身造成了莉迪亚的死亡。' },
  { id:HYPOTHESIS_IDS.RECORD_FAKED, title:'门窗记录造假', statement:'旧案的门窗记录是伪造的。' },
];
