import {newClass,validClass} from './loadout.js?v=24';
export const CLASS_BANK_STORE='thilogic.fps.class-bank.v1';
export const CLASS_COUNT=5;
export function createClassBank(value,saved=[],draft=null){
 const classes=[];
 if(value?.version===1&&Array.isArray(value.classes)){
  for(let i=0;i<CLASS_COUNT;i++)classes.push(validClass(value.classes[i])||newClass('Klasse '+(i+1)));
 }else{
  const recent=validClass(draft),records=saved.map(validClass).filter(Boolean);
  const candidates=recent?[recent,...records.filter(r=>!recent.id||r.id!==recent.id)]:records;
  for(let i=0;i<CLASS_COUNT;i++)classes.push(candidates[i]||newClass('Klasse '+(i+1)));
 }
 const ids=new Set();
 for(const record of classes){if(record.id&&ids.has(record.id))record.id=null;if(record.id)ids.add(record.id);}
 return classes;
}
