'use client';
import {BookOpen,House,MapPin,Users,UtensilsCrossed,WalletCards} from 'lucide-react';
import {TASK_TEMPLATES,TASK_TEMPLATE_BROWSE,TASK_TEMPLATE_CATEGORIES,type TaskTemplateCategory} from '../content/task-templates';

const icons={home:House,meal:UtensilsCrossed,money:WalletCards,work:BookOpen,people:Users,digital:MapPin};
export const taskCategoryName=(id:TaskTemplateCategory)=>TASK_TEMPLATE_CATEGORIES.find(category=>category.id===id)!.label;
export function TaskCategoryIcon({category,size=18}:{category:TaskTemplateCategory;size?:number}){const Icon=icons[category];return <Icon size={size} aria-hidden="true"/>;}

const art:Partial<Record<TaskTemplateCategory,string>>={home:'/task-zine/home.webp',work:'/task-zine/work.webp',money:'/task-zine/money.webp'};
const palettes=['cobalt','lime','orchid','peach','ice','ink'];

/** A pocket-zine cover shared by the catalogue, draft and user's saved plan.
 * The catalogue number is decorative, never a claim about user activity. */
export function TaskPlanCover({category,templateId,title,description,badge,photo,photoPosition,heading=false,inButton=false}:{category:TaskTemplateCategory;templateId?:string;title:string;description:string;badge:string;photo?:string;photoPosition?:string;heading?:boolean;inButton?:boolean}){
 const Title=heading?'h3':'span',Box=inButton?'span':'div';
 const index=TASK_TEMPLATE_BROWSE.findIndex(template=>template.id===templateId),position=TASK_TEMPLATES.findIndex(template=>template.id===templateId),local=position<0?0:position%5;
 const offset={home:1,meal:3,money:1,work:0,people:2,digital:4}[category];
 const illustration=art[category],image=illustration||photo,format=illustration?'graphic':photo?'photo':'type';
 return <Box className="task-plan-cover" data-category={category} data-palette={palettes[(offset+local)%palettes.length]} data-format={format}>
  <Box className="task-cover-meta"><span><TaskCategoryIcon category={category}/>{taskCategoryName(category)}</span><span className="task-cover-badge">{badge}</span></Box>
  <Box className="task-cover-body">
   {image&&<Box className="task-cover-image"><img src={image} alt="" loading="lazy" decoding="async" width={480} height={480} style={{objectPosition:illustration?'50% 50%':photoPosition||'50% 50%'}}/>{index>=0&&<span className="task-cover-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>}</Box>}
   <Box className="task-cover-copy">{!image&&index>=0&&<span className="task-cover-type-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>}<Title className="task-cover-title">{title}</Title><span className="task-cover-description">{description}</span></Box>
  </Box>
 </Box>;
}
