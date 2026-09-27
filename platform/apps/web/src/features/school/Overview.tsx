import { useQuery } from '@tanstack/react-query';
import { BookOpen, GraduationCap, Users } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { DataState } from '../student/StudentHome';
import './school.css';

export function SchoolOverview({ admin = false }: { admin?: boolean }) {
  const auth = useAuth(); const en = auth.locale === 'en';
  const query = useQuery({ queryKey: ['school-overview', auth.session?.user.id], queryFn: async () => {
    const client = await getSupabaseClient(); const [classes, students, courses, members] = await Promise.all([
      client.from('classes').select('id,name,status,teacher_id').order('name'),
      client.from('student_profiles').select('user_id,username,must_change_password,onboarding_complete'),
      client.from('courses').select('id,title,slug'),
      client.from('class_members').select('class_id,student_id'),
    ]); if(classes.error || students.error || courses.error || members.error) throw new Error('load');
    return { classes: classes.data, students: students.data, courses: courses.data, members: members.data };
  }});
  return <section className="school-page"><header><span className="eyebrow"><GraduationCap size={18}/>{en ? 'Learning together' : 'เรียนรู้ไปด้วยกัน'}</span><h1>{admin ? (en ? 'School overview' : 'ภาพรวมโรงเรียน') : (en ? 'My classroom' : 'ห้องเรียนของฉัน')}</h1><p>{auth.profile?.display_name}</p></header>{query.isPending ? <DataState loading/> : query.isError ? <DataState error retry={() => void query.refetch()}/> : <><div className="school-metrics">{[{ icon: Users, label: en?'Students':'นักเรียน', value: query.data.students.length },{ icon: GraduationCap, label: en?'Classes':'ชั้นเรียน', value: query.data.classes.length },{ icon: BookOpen, label: en?'Courses':'คอร์ส', value: query.data.courses.length }].map(({icon:Icon,label,value}) => <article key={label}><Icon size={24}/><strong>{value}</strong><span>{label}</span></article>)}</div><h2>{en ? 'My classes' : 'ชั้นเรียนของฉัน'}</h2><div className="school-class-grid">{query.data.classes.map(item => <article key={item.id}><div className="class-icon"><GraduationCap size={26}/></div><h3>{item.name}</h3><p>{query.data.members.filter(member => member.class_id === item.id).length} {en ? 'students' : 'คน'}</p><span>{item.status === 'active' ? (en ? 'Active' : 'กำลังเรียน') : (en ? 'Archived' : 'เก็บถาวร')}</span></article>)}</div>{!query.data.classes.length && <DataState empty={en ? 'Assigned classes will appear here.' : 'ชั้นเรียนที่ได้รับมอบหมายจะปรากฏที่นี่'}/>}</>}</section>;
}
