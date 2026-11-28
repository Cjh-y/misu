export const SCENES={BAKER_STREET:'221b',HALL:'hall',LYDIA_ROOM:'lydia-room'} as const;
export const EVIDENCE_IDS={
  CASE_TESTIMONY:'E01',HALF_BOTTLE:'E02',DELIVERY_PROCESS:'E03',SEALED_WALL:'E04',REPAIR_ORDER:'E05',
  DOOR_WINDOW_LOCK:'E06',FIXED_BED:'E07',VENT_MESH:'E08',FALSE_BELL_ROPE:'E09',BEDSIDE_SAMPLES:'E10',
  SAFE_SNAKE:'E11',PRESCRIPTION:'E12',TRUST_SUMMARY:'E13',MEDICINE_REGISTER:'E14',MANOR_LEDGER:'E15',
  LYDIA_NOTE:'E16',SEALED_CUP:'E17',SILVER_WHISTLE:'E18',MAINTENANCE_ORDER:'E19',MAINTENANCE_BASKET:'E20',
  LAB_REPORT:'E21',
} as const;
export const HYPOTHESIS_IDS={
  ANIMAL_THROUGH_VENT:'animal-through-vent',PREEXISTING_DANGER:'preexisting-danger',SOUND_THROUGH_VENT:'sound-through-vent',
  STAGED_APPARATUS:'staged-apparatus',DRUG_IN_MEDICINE:'drug-in-medicine',PRENUPTIAL_AUDIT:'prenuptial-audit',
  MARTHA_BOTH_CASES:'martha-both-cases',INHERITANCE_MOTIVE:'inheritance-motive',REPAIR_PRETEXT:'repair-pretext',
  SNAKE_AS_RIBBON:'snake-as-ribbon',WHISTLE_KILLS:'whistle-kills',RECORD_FAKED:'record-faked',
} as const;
export const INTERACTABLE_IDS={DOOR_WINDOW_LOCK:'lydia-door-window-lock',VENT_MESH:'lydia-vent-mesh',FALSE_BELL_ROPE:'lydia-false-bell-rope'} as const;
