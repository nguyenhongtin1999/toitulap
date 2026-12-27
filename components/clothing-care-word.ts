'use client';
import {createContext,useContext} from 'react';

/** Món chưa mặc được đang chờ việc gì: đang giặt, đang phơi, chờ ủi hay chờ sửa. Trang cha cho câu trả lời theo từng món; đứng riêng thì là “Đang giặt”. */
export const CareWordContext=createContext<(id:string)=>string>(()=>'Đang giặt');
export const useCareWord=()=>useContext(CareWordContext);
