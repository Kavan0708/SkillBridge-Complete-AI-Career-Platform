from app import create_app,db
from app.models import User,Profile,Internship
app=create_app()
with app.app_context():
 def ensure(email,name,pw,role):
  u=User.query.filter_by(email=email).first()
  if not u:
   u=User(name=name,email=email,role=role);u.set_password(pw);db.session.add(u);db.session.flush();db.session.add(Profile(user_id=u.id))
  return u
 admin=ensure('admin@skillbridge.local','SkillBridge Admin','Admin@12345','admin');co=ensure('company@skillbridge.local','BrightByte Technologies','Company@12345','company');ensure('student@skillbridge.local','Demo Student','Student@12345','student');db.session.commit()
 if Internship.query.count()==0:
  for title,desc,skills,loc,stip,dur,mode in [('Python Developer Intern','Build APIs and automation tools using Python, Flask and SQL.','Python, Flask, SQL, Git','Ahmedabad','₹8,000/month','3 months','Hybrid'),('Frontend Developer Intern','Build responsive interfaces and React components.','React, JavaScript, Tailwind CSS','Remote','₹10,000/month','4 months','Remote'),('Data Analyst Intern','Clean data, build dashboards and communicate insights.','Python, SQL, Excel, Power BI','Ahmedabad','₹7,000/month','3 months','On-site'),('AI/ML Intern','Prototype machine learning workflows and evaluate models.','Python, Machine Learning, Pandas','Remote','₹12,000/month','6 months','Remote')]:db.session.add(Internship(company_id=co.id,title=title,description=desc,skills=skills,location=loc,stipend=stip,duration=dur,mode=mode))
  db.session.commit()
 print('Seeded demo accounts and internships.')
