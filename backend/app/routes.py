import os,uuid,json
from flask import Blueprint,request,jsonify,current_app
from flask_jwt_extended import create_access_token,jwt_required,get_jwt_identity
from werkzeug.utils import secure_filename
import fitz
from app import db
from app.models import User,Profile,Internship,Application,SavedInternship,Resume
from app.ai import resume_analysis,roadmap,questions,feedback
api=Blueprint('api',__name__)
def err(s,c=400): return jsonify({'error':s}),c
def me(): return db.session.get(User,int(get_jwt_identity()))
def require(*roles):
 u=me(); return u if u and u.role in roles else None
def pack(u):
 p=Profile.query.filter_by(user_id=u.id).first(); return {'user':u.public(),'profile':{k:getattr(p,k) for k in ['college','degree','graduation_year','bio','location','portfolio_url','skills']} if p else {}}
@api.get('/health')
def health(): return jsonify(status='ok',service='SkillBridge API')
@api.post('/auth/register')
def register():
 d=request.get_json() or {}; name=(d.get('name') or '').strip(); email=(d.get('email') or '').strip().lower(); pw=d.get('password',''); role=d.get('role','student')
 if not name or '@' not in email or len(pw)<8 or role not in ['student','company']: return err('Provide name, valid email, password (8+ chars), and student/company role.')
 if User.query.filter_by(email=email).first(): return err('Email already registered.',409)
 u=User(name=name,email=email,role=role); u.set_password(pw); db.session.add(u); db.session.flush(); db.session.add(Profile(user_id=u.id)); db.session.commit(); return jsonify(token=create_access_token(identity=str(u.id)),user=u.public()),201
@api.post('/auth/login')
def login():
 d=request.get_json() or {}; u=User.query.filter_by(email=(d.get('email') or '').lower().strip()).first()
 if not u or not u.check_password(d.get('password','')): return err('Invalid email or password.',401)
 return jsonify(token=create_access_token(identity=str(u.id)),user=u.public())
@api.get('/me')
@jwt_required()
def get_me(): return jsonify(pack(me()))
@api.put('/profile')
@jwt_required()
def profile_update():
 u=me(); p=Profile.query.filter_by(user_id=u.id).first(); d=request.get_json() or {}
 for k in ['college','degree','bio','location','portfolio_url','skills']:
  if k in d:setattr(p,k,str(d[k])[:5000])
 if d.get('graduation_year'):
  try:p.graduation_year=int(d['graduation_year'])
  except:return err('Graduation year must be numeric.')
 db.session.commit(); return jsonify(pack(u))
@api.get('/internships')
def list_internships():
 q=Internship.query.filter_by(status='Open'); term=request.args.get('q',''); loc=request.args.get('location','')
 if term:q=q.filter(db.or_(Internship.title.ilike(f'%{term}%'),Internship.skills.ilike(f'%{term}%'),Internship.description.ilike(f'%{term}%')))
 if loc:q=q.filter(Internship.location.ilike(f'%{loc}%'))
 return jsonify([x.public() for x in q.order_by(Internship.created_at.desc()).all()])
@api.post('/internships')
@jwt_required()
def create_internship():
 u=require('company','admin'); d=request.get_json() or {}
 if not u:return err('Company role required.',403)
 if not d.get('title') or not d.get('description'):return err('Title and description are required.')
 x=Internship(company_id=u.id,title=d['title'][:180],description=d['description'],skills=d.get('skills',''),location=d.get('location','Remote'),stipend=d.get('stipend','Not specified'),duration=d.get('duration','3 months'),mode=d.get('mode','Remote')); db.session.add(x);db.session.commit();return jsonify(x.public()),201
@api.post('/internships/<int:iid>/apply')
@jwt_required()
def apply(iid):
 u=require('student'); x=db.session.get(Internship,iid)
 if not u:return err('Student role required.',403)
 if not x or x.status!='Open':return err('Internship unavailable.',404)
 if Application.query.filter_by(internship_id=iid,student_id=u.id).first():return err('Already applied.',409)
 a=Application(internship_id=iid,student_id=u.id,cover_note=(request.get_json() or {}).get('cover_note',''));db.session.add(a);db.session.commit();return jsonify(message='Application submitted',id=a.id),201
@api.get('/applications')
@jwt_required()
def applications():
 u=me()
 if u.role=='student': rows=Application.query.filter_by(student_id=u.id).all()
 elif u.role=='company': rows=Application.query.join(Internship).filter(Internship.company_id==u.id).all()
 elif u.role=='admin': rows=Application.query.all()
 else: rows=[]
 return jsonify([a.public() for a in rows])
@api.put('/applications/<int:aid>')
@jwt_required()
def app_status(aid):
 u=require('company','admin'); a=db.session.get(Application,aid)
 if not u:return err('Company role required.',403)
 if not a:return err('Application not found.',404)
 if u.role=='company' and a.internship.company_id!=u.id:return err('Not your internship.',403)
 s=(request.get_json() or {}).get('status')
 if s not in ['Under Review','Shortlisted','Rejected','Selected']:return err('Invalid status.')
 a.status=s;db.session.commit();return jsonify(a.public())
@api.post('/internships/<int:iid>/save')
@jwt_required()
def save(iid):
 u=require('student'); x=db.session.get(Internship,iid)
 if not u:return err('Student role required.',403)
 if not x:return err('Internship not found.',404)
 s=SavedInternship.query.filter_by(student_id=u.id,internship_id=iid).first()
 if s:db.session.delete(s);saved=False
 else:db.session.add(SavedInternship(student_id=u.id,internship_id=iid));saved=True
 db.session.commit();return jsonify(saved=saved)
@api.get('/saved')
@jwt_required()
def saved():
 u=require('student')
 if not u:return err('Student role required.',403)
 return jsonify([db.session.get(Internship,s.internship_id).public() for s in SavedInternship.query.filter_by(student_id=u.id).all()])
@api.post('/ai/resume')
@jwt_required()
def ai_resume():
 u=require('student'); f=request.files.get('resume')
 if not u:return err('Student role required.',403)
 if not f or not f.filename.lower().endswith('.pdf'):return err('Upload a PDF resume.')
 path=os.path.join(current_app.config['UPLOAD_FOLDER'],uuid.uuid4().hex+'_'+secure_filename(f.filename));f.save(path)
 try:
  doc=fitz.open(path);txt='\n'.join(p.get_text() for p in doc)[:20000];doc.close()
  if len(txt.strip())<50:return err('Could not extract text. Upload a text-based PDF.')
  result=resume_analysis(txt);r=Resume(student_id=u.id,filename=secure_filename(f.filename),extracted_text=txt,analysis_json=json.dumps(result));db.session.add(r);db.session.commit();return jsonify(analysis=result,resume_id=r.id)
 except Exception as e:return err(str(e),503)
 finally:
  if os.path.exists(path):os.remove(path)
@api.post('/ai/roadmap')
@jwt_required()
def ai_roadmap():
 u=require('student')
 if not u:return err('Student role required.',403)
 d=request.get_json() or {};p=Profile.query.filter_by(user_id=u.id).first()
 try:return jsonify(roadmap(d.get('skills',p.skills or ''),d.get('target_role','Software Developer')))
 except Exception as e:return err(str(e),503)
@api.post('/ai/interview/questions')
@jwt_required()
def ai_questions():
 d=request.get_json() or {}
 try:return jsonify(questions(d.get('role','Software Developer'),d.get('level','Beginner')))
 except Exception as e:return err(str(e),503)
@api.post('/ai/interview/evaluate')
@jwt_required()
def ai_evaluate():
 d=request.get_json() or {}
 if not d.get('question') or not d.get('answer'):return err('Question and answer required.')
 try:return jsonify(feedback(d['question'],d['answer']))
 except Exception as e:return err(str(e),503)
@api.get('/admin/overview')
@jwt_required()
def admin_overview():
 if not require('admin'):return err('Admin only.',403)
 return jsonify(users=User.query.count(),students=User.query.filter_by(role='student').count(),companies=User.query.filter_by(role='company').count(),internships=Internship.query.count(),applications=Application.query.count())
@api.get('/admin/users')
@jwt_required()
def admin_users():
 if not require('admin'):return err('Admin only.',403)
 return jsonify([u.public() for u in User.query.order_by(User.created_at.desc()).all()])
@api.put('/admin/internships/<int:iid>')
@jwt_required()
def admin_close():
 if not require('admin'):return err('Admin only.',403)
 x=db.session.get(Internship,iid)
 if not x:return err('Not found.',404)
 s=(request.get_json() or {}).get('status')
 if s not in ['Open','Closed','Flagged']:return err('Invalid status.')
 x.status=s;db.session.commit();return jsonify(x.public())
