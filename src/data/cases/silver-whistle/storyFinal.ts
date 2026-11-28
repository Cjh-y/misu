import type { EvidenceId } from '../../../core/types';
import { EVIDENCE_IDS } from '../../../core/ids';

/**
 * Final-case blueprint. These definitions document the complete 2026-11-28
 * script and are intentionally not wired into the playable slice yet: scenes
 * marked `awaiting-art` need their room art and the generic NPC/dialogue
 * runtime before they can be reached.
 */

export type PlannedSceneStatus = 'playable' | 'awaiting-art';

export interface FinalSceneDefinition {
  id: string;
  name: string;
  status: PlannedSceneStatus;
  purpose: string;
  evidence: EvidenceId[];
  artNeeds: string[];
}

export const FINAL_SCENES: FinalSceneDefinition[] = [
  {
    id:'221b', name:'贝克街 221B', status:'playable',
    purpose:'开场对话，取得 E01/E02，随后前往庄园。',
    evidence:[EVIDENCE_IDS.CASE_TESTIMONY, EVIDENCE_IDS.HALF_BOTTLE],
    artNeeds:[],
  },
  {
    id:'hall', name:'庄园走廊', status:'playable',
    purpose:'连接三间卧室、配膳间与阁楼；到达时取得 E03。',
    evidence:[EVIDENCE_IDS.DELIVERY_PROCESS],
    artNeeds:['通往艾琳原房、医生房、配膳间、阁楼的门口与钥匙板'],
  },
  {
    id:'irene-room', name:'艾琳原房', status:'awaiting-art',
    purpose:'调查封墙与维修单，取得检修间许可。',
    evidence:[EVIDENCE_IDS.SEALED_WALL, EVIDENCE_IDS.REPAIR_ORDER],
    artNeeds:['房间底图与门叶','施工围栏','裂开的墙纸/填平墙面','维修单'],
  },
  {
    id:'lydia-room', name:'莉迪亚旧房', status:'playable',
    purpose:'E06–E10，局部推理“危险怎样进入密室”。',
    evidence:[EVIDENCE_IDS.DOOR_WINDOW_LOCK, EVIDENCE_IDS.FIXED_BED, EVIDENCE_IDS.VENT_MESH, EVIDENCE_IDS.FALSE_BELL_ROPE, EVIDENCE_IDS.BEDSIDE_SAMPLES],
    artNeeds:[],
  },
  {
    id:'grayson-room', name:'格雷森医生房', status:'awaiting-art',
    purpose:'E11–E13，医生返回后的追问。',
    evidence:[EVIDENCE_IDS.SAFE_SNAKE, EVIDENCE_IDS.PRESCRIPTION, EVIDENCE_IDS.TRUST_SUMMARY],
    artNeeds:['房间底图与门叶','蛇笼与蛇','药架/药瓶','保险箱内文件','处方签'],
  },
  {
    id:'pantry', name:'配膳间', status:'awaiting-art',
    purpose:'E14–E16，账簿点选，管家追问，守夜第一阶段。',
    evidence:[EVIDENCE_IDS.MEDICINE_REGISTER, EVIDENCE_IDS.MANOR_LEDGER, EVIDENCE_IDS.LYDIA_NOTE, EVIDENCE_IDS.SEALED_CUP],
    artNeeds:['房间底图与门叶','送药托盘','登记簿','庄园账簿','撕头便条','旧封存盒'],
  },
  {
    id:'attic', name:'阁楼检修间', status:'awaiting-art',
    purpose:'E18–E20，试鸣，守夜第二阶段。',
    evidence:[EVIDENCE_IDS.SILVER_WHISTLE, EVIDENCE_IDS.MAINTENANCE_ORDER, EVIDENCE_IDS.MAINTENANCE_BASKET],
    artNeeds:['阁楼底图','气囊报时器/银哨','传声管','维修篮与编织线','旧柜、积尘'],
  },
  {
    id:'drawing-room', name:'庄园客厅', status:'awaiting-art',
    purpose:'次日结局与完整结案总结。',
    evidence:[],
    artNeeds:['客厅底图','晨曦光效','莱斯特雷德站位'],
  },
];

export interface FinalDialogueLine { id:string; speaker:string; text:string; effect?:{kind:'evidence';id:EvidenceId} }

export const ARRIVAL_DIALOGUE: FinalDialogueLine[] = [
  {id:'arrival-martha',speaker:'玛莎',text:'医生去了镇上的诊所。你们能来真好。艾琳的房间已经搬去了迪莉娅的旧房。'},
  {id:'arrival-irene',speaker:'艾琳',text:'不是我选的。是您说我原来的房间墙体危险。'},
  {id:'arrival-martha-2',speaker:'玛莎',text:'当然。工匠都这么说。'},
  {id:'arrival-watson',speaker:'华生',text:'今晚的睡前药由谁准备？'},
  {id:'arrival-martha-3',speaker:'玛莎',text:'医生负责原药，我在配膳间分装，十点半送来。两年前也是这样。'},
  {id:'arrival-evidence',speaker:'系统',text:'获得 E03【送药流程】：医生负责原药，管家单独分装、递送。',effect:{kind:'evidence',id:EVIDENCE_IDS.DELIVERY_PROCESS}},
];

export const DOCTOR_RETURN_DIALOGUE: FinalDialogueLine[] = [
  {id:'doctor-accuse',speaker:'格雷森',text:'你们认为我杀了莉迪亚？'},
  {id:'doctor-holmes',speaker:'福尔摩斯',text:'我们在调查事实。药怎么送去房间？'},
  {id:'doctor-process',speaker:'格雷森',text:'我每周把一瓶交给玛莎。日常分装和配送由她管理。我今晚还得去诊所，有急病人。'},
  {id:'doctor-rope',speaker:'格雷森',text:'那屋的旧铃早坏了。这条绳不是我装的。我昨天才看见。'},
  {id:'doctor-inheritance',speaker:'格雷森',text:'我不喜欢她们离家，但年金不会减少。倒是明天的账目，让玛莎一整周都睡不好。'},
];

export const MARTHA_QUESTIONING: FinalDialogueLine[] = [
  {id:'martha-questioned',speaker:'玛莎',text:'账上有错，是工匠送错了单据。'},
  {id:'martha-repair',speaker:'玛莎',text:'我谨慎一点罢了。'},
  {id:'martha-rope',speaker:'玛莎',text:'那绳一直都在。'},
  {id:'martha-medicine',speaker:'玛莎',text:'药放久了会变色。'},
];

export const NIGHT_CONFRONTATION_DIALOGUE: FinalDialogueLine[] = [
  {id:'night-holmes',speaker:'福尔摩斯',text:'一台早已停用的机器，为什么两次都在你送药之后报时？你的钟很准，关于蛇的故事却没有发生。'},
  {id:'night-lestrade',speaker:'莱斯特雷德',text:'人我会带走。旧案和新证据会一起交给法庭。'},
];

export const ENDING_DIALOGUE: FinalDialogueLine[] = [
  {id:'ending-irene',speaker:'艾琳',text:'所以，姐姐说的带子究竟是什么？'},
  {id:'ending-holmes-1',speaker:'福尔摩斯',text:'玛莎下的药中不仅致死，还有眩晕作用。带子确实指向蛇，是出现在通风管道的蛇。在药作用下，迪莉娅把运动的蛇看成了发带，于是在恐惧中死去了。'},
  {id:'ending-holmes-2',speaker:'福尔摩斯',text:'但通风管道的大小不足以让蛇进出。玛莎将蛇放入通风管道，只是为了制造恐惧。'},
  {id:'ending-holmes-3',speaker:'福尔摩斯',text:'而她制造的假铃绳，更是借用固定的床进一步让我们把注意力放在连接两个房间的通风管道上，将嫌疑嫁祸给医生。'},
  {id:'ending-lestrade',speaker:'莱斯特雷德',text:'人我会带走。旧案和新证据会一起交给法庭。'},
];

export interface FinalReasoningOption { id:string; text:string; verdict:'supported'|'contradicted'|'possible' }
export interface FinalReasoningQuestion {
  id:string; question:string; prompt?:string; evidence:EvidenceId[];
  options:FinalReasoningOption[];
}

export const FINAL_REASONING: FinalReasoningQuestion[] = [
  {
    id:'entry',question:'危险怎样进入密室？',
    evidence:[EVIDENCE_IDS.VENT_MESH,EVIDENCE_IDS.FALSE_BELL_ROPE,EVIDENCE_IDS.DELIVERY_PROCESS,EVIDENCE_IDS.MEDICINE_REGISTER,EVIDENCE_IDS.LAB_REPORT],
    options:[
      {id:'A',text:'医生的蛇穿孔进入密室，沿铃绳袭击。',verdict:'contradicted'},
      {id:'B',text:'有害成分随睡前药在锁门前进入。',verdict:'supported'},
      {id:'C',text:'哨声本身致死。',verdict:'contradicted'},
    ],
  },
  {
    id:'misdirection',question:'哪些异常是在误导？',
    prompt:'组合 E07 + E09 + E18：床早已固定，绳却近期才出现；哨声来自非致死报时器。',
    evidence:[EVIDENCE_IDS.FIXED_BED,EVIDENCE_IDS.FALSE_BELL_ROPE,EVIDENCE_IDS.SILVER_WHISTLE],
    options:[
      {id:'stage',text:'旧设施 + 新布置 + 定时报时，让人误以为危险来自隔壁。',verdict:'supported'},
    ],
  },
  {
    id:'marriage',question:'婚约为什么危险？',
    evidence:[EVIDENCE_IDS.TRUST_SUMMARY,EVIDENCE_IDS.MANOR_LEDGER,EVIDENCE_IDS.LYDIA_NOTE],
    options:[
      {id:'A',text:'继父将失去生活年金。',verdict:'contradicted'},
      {id:'B',text:'婚前清算将揭露重复报账。',verdict:'supported'},
      {id:'C',text:'继父单纯反对婚事。',verdict:'possible'},
    ],
  },
  {
    id:'ribbon',question:'迪莉娅临终前所喊的“带子”最有可能与什么有关？',
    prompt:'与带子花纹相似的蛇出现在通风管道里，制造恐惧但不能通过通风管道。',
    evidence:[EVIDENCE_IDS.VENT_MESH,EVIDENCE_IDS.SAFE_SNAKE,EVIDENCE_IDS.BEDSIDE_SAMPLES],
    options:[
      {id:'ribbon',text:'发带与蛇的斑纹相似，莉迪亚在恐惧中把蛇误认成发带。',verdict:'supported'},
    ],
  },
  {
    id:'culprit',question:'谁与旧案和今夜都有关？',
    evidence:[EVIDENCE_IDS.DELIVERY_PROCESS,EVIDENCE_IDS.MEDICINE_REGISTER,EVIDENCE_IDS.LAB_REPORT,EVIDENCE_IDS.MANOR_LEDGER,EVIDENCE_IDS.LYDIA_NOTE,EVIDENCE_IDS.SEALED_CUP,EVIDENCE_IDS.FALSE_BELL_ROPE,EVIDENCE_IDS.MAINTENANCE_ORDER,EVIDENCE_IDS.MAINTENANCE_BASKET],
    options:[
      {id:'grayson',text:'格雷森医生',verdict:'contradicted'},
      {id:'martha',text:'玛莎',verdict:'supported'},
      {id:'unknown',text:'尚不能确定',verdict:'possible'},
    ],
  },
];

export const ACCUSATION_EVIDENCE_GROUPS = {
  opportunity:['E03','E14','E21'],
  motive:['E15','E16','E17'],
  staging:['E09','E19','E20'],
} as const satisfies Record<string, readonly EvidenceId[]>;

export interface NightWatchPlan {
  id:'A'|'B'|'C'; title:string; description:string; outcome:string;
}

export const NIGHT_WATCH_PLANS: NightWatchPlan[] = [
  {
    id:'A', title:'守在通气孔下',
    description:'等待动物出现，只观察假机关。',
    outcome:'错过配药过程，并因动静过大惊扰管家；守夜失败，可从守夜前检查点重来。',
  },
  {
    id:'B', title:'移走艾琳，潜藏配膳间',
    description:'22:30 查看托盘、对照原药标签，由华生现场检验并封存整瓶新药；23:00 哨声响起后现身对质。',
    outcome:'取得现场证据，莱斯特雷德接管钥匙、报时器和药瓶。',
  },
  {
    id:'C', title:'立刻撤离并报案',
    description:'把艾琳安置到村庄旅店，交出已收集资料。',
    outcome:'安全撤离，案件移交；没有现场抓捕，玩家可返回调查阶段。',
  },
];

export const CASE_CLOSURE = {
  culprit:'玛莎·里德',
  summary:[
    '真凶：玛莎·里德，通过重复报销把庄园财产转向弟弟的商行。',
    '旧案：莉迪亚婚前核账，查出重复收据，准备与管家对质；玛莎在日常分装药时加入有害成分，并要求恢复十一点报时。',
    '今案：艾琳的婚前清算再次威胁玛莎；她谎称维修未完，让艾琳住回旧房，复用异常分装药与报时器，并添加假铃绳。',
    '密室：药在锁门前由日常托盘带入；门窗确实锁着。',
    '哨声：旧报时器的一次工作循环，是人为安排的声响误导。',
    '固定床与通气孔：都早于命案；细网阻止动物穿过，新绳伪装成凶器。',
    '继父：文件推翻了财产动机，但未证明他杀人。',
  ],
} as const;

/** Final-script references that still need an explicit definition. */
export const SCRIPT_GAPS = {
  E02:{ issue:'终稿称艾琳“没碰那瓶药”，但证据名仍写作“半瓶睡前药”。当前实现采用“未服用”的叙述。' },
  E17:{ issue:'推理与指认引用 E17，终稿正文未定义；当前按旧版参考稿补为“旧封存药杯”。', provisional:true },
  E21:{ issue:'推理与守夜引用 E21，终稿正文未定义；当前按旧版参考稿补为“对照检验报告”。', provisional:true },
  names:{ issue:'终稿混用“迪莉娅/莉迪亚”“玛莎/玛琳”；数据统一使用“莉迪亚”“玛莎”。' },
  snake:{ issue:'结局称蛇出现在通风管道，又称管道不足以让蛇进出；需要在定稿时明确蛇的放置方式。' },
} as const;
