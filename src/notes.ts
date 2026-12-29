import {t} from './locale'
export type Note = {id:string,rev:string,modified:number,title:string,body:string,color:number,pin:boolean,trash:boolean,cover:boolean};
export const colors=['#8561eb','#ff9c43','#4ab68e','#5e97ee','#f2769c','#9296a5'];
export const labels=[t('Mor'),t('Turuncu'),t('Yeşil'),t('Mavi'),t('Pembe'),t('Gri')];
