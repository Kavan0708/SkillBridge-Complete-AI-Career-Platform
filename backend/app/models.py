from datetime import datetime
from werkzeug.security import generate_password_hash,check_password_hash
from app import db
class User(db.Model):
 id=db.Column(db.Integer,primary_key=True); name=db.Column(db.String(120),nullable=False); email=db.Column(db.String(180),unique=True,nullable=False,index=True); password_hash=db.Column(db.String(255),nullable=False); role=db.Column(db.String(20),nullable=False,default='student'); created_at=db.Column(db.DateTime,default=datetime.utcnow)
 def set_password(self,p): self.password_hash=generate_password_hash(p)
 def check_password(self,p): return check_password_hash(self.password_hash,p)
 def public(self): return {'id':self.id,'name':self.name,'email':self.email,'role':self.role}
class Profile(db.Model):
 id=db.Column(db.Integer,primary_key=True); user_id=db.Column(db.Integer,db.ForeignKey('user.id'),unique=True,nullable=False); college=db.Column(db.String(180),default=''); degree=db.Column(db.String(180),default=''); graduation_year=db.Column(db.Integer); bio=db.Column(db.Text,default=''); location=db.Column(db.String(120),default=''); portfolio_url=db.Column(db.String(500),default=''); skills=db.Column(db.Text,default='')
class Internship(db.Model):
 id=db.Column(db.Integer,primary_key=True); company_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False); title=db.Column(db.String(180),nullable=False); description=db.Column(db.Text,nullable=False); skills=db.Column(db.String(500),default=''); location=db.Column(db.String(120),default='Remote'); stipend=db.Column(db.String(80),default='Not specified'); duration=db.Column(db.String(80),default='3 months'); mode=db.Column(db.String(30),default='Remote'); status=db.Column(db.String(20),default='Open'); created_at=db.Column(db.DateTime,default=datetime.utcnow); company=db.relationship('User')
 def public(self): return {'id':self.id,'title':self.title,'description':self.description,'skills':self.skills,'location':self.location,'stipend':self.stipend,'duration':self.duration,'mode':self.mode,'status':self.status,'company':self.company.name,'company_id':self.company_id}
class Application(db.Model):
 id=db.Column(db.Integer,primary_key=True); internship_id=db.Column(db.Integer,db.ForeignKey('internship.id'),nullable=False); student_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False); cover_note=db.Column(db.Text,default=''); status=db.Column(db.String(30),default='Applied'); created_at=db.Column(db.DateTime,default=datetime.utcnow); internship=db.relationship('Internship'); student=db.relationship('User')
 def public(self): return {'id':self.id,'internship':self.internship.public(),'student':self.student.public(),'cover_note':self.cover_note,'status':self.status}
class SavedInternship(db.Model):
 id=db.Column(db.Integer,primary_key=True); student_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False); internship_id=db.Column(db.Integer,db.ForeignKey('internship.id'),nullable=False); __table_args__=(db.UniqueConstraint('student_id','internship_id'),)
class Resume(db.Model):
 id=db.Column(db.Integer,primary_key=True); student_id=db.Column(db.Integer,db.ForeignKey('user.id'),nullable=False); filename=db.Column(db.String(255),nullable=False); extracted_text=db.Column(db.Text,default=''); analysis_json=db.Column(db.Text,default=''); created_at=db.Column(db.DateTime,default=datetime.utcnow)
