import {unitBankSchema} from './schema';
const files=import.meta.glob('../../content/toeic/units/*.json',{eager:true,import:'default'});
// Test-only eager fixtures. Production loads selected units on demand.
export const toeicBanks=Object.values(files).map(v=>unitBankSchema.parse(v));
