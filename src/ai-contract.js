export const deepSeekModel='deepseek-r1:1.5b';
export const deepSeekLabel='DeepSeek R1 Distill 1.5B · Q4_K_M';

const limits={tasksDone:1000,tasksRecorded:1000,studyMinutes:10080,modulesDone:100};

export function validMetrics(value) {
 if(value===undefined)return true;
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.keys(value).every(key=>key==='vacation'?typeof value[key]==='boolean':Object.hasOwn(limits,key)&&Number.isInteger(value[key])&&value[key]>=0&&value[key]<=limits[key]);
}

export function validContext(value) {
 return value===undefined||Array.isArray(value)&&value.length<=2&&value.every(item=>item&&['user','assistant'].includes(item.role)&&typeof item.text==='string'&&item.text.length<=320&&Object.keys(item).every(key=>key==='role'||key==='text'));
}
