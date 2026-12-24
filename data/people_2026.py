# 2026 team personnel by function. Sources noted per row; see README in the hub's people view.
W={"mer":"https://en.wikipedia.org/wiki/Mercedes_W17","fer":"https://en.wikipedia.org/wiki/Ferrari_SF-26","rbr":"https://en.wikipedia.org/wiki/Red_Bull_Racing_RB22",
   "mcl":"https://en.wikipedia.org/wiki/McLaren_MCL40","rb":"https://en.wikipedia.org/wiki/Racing_Bulls_VCARB_03","alp":"https://en.wikipedia.org/wiki/Alpine_A526",
   "has":"https://en.wikipedia.org/wiki/Haas_VF-26","aud":"https://en.wikipedia.org/wiki/Audi_R26","wil":"https://en.wikipedia.org/wiki/Williams_FW48",
   "ast":"https://en.wikipedia.org/wiki/Aston_Martin_AMR26","cad":"https://en.wikipedia.org/wiki/Cadillac_MAC-26"}
MM="https://www.motorsportmagazine.com/articles/single-seaters/f1/who-are-all-the-f1-race-engineers-in-2026/"
IMS="https://www.indymotorspeedway.com/26_F1_team.html"
RF="https://www.racefans.net/f1-information/f1-teams/mercedes/"
EK="https://expokinetic.com/people"
LAMB="https://en.wikipedia.org/wiki/Gianpiero_Lambiase"
ING="https://en.wikipedia.org/wiki/Mark_Ingham"
MCLR="https://www.dive-bomb.com/article/the-resurgence-of-mclaren-an-effort-that-continues-into-the-2026-f1-season"
HAM="https://www.formula1.com/en/latest/article/hamilton-to-get-new-race-engineer-for-2026-season-as-adami-moves-to-ferrari.1WVOwZfz9mnJ1XKjmgz8Yu"
P=[]
def a(t,f,name,role,src,note=None):P.append((t,f,name,role,src,note))
# Mercedes
for n,r in [("James Allison","Technical Director"),("Simone Resta","Deputy Technical Director")]:a("mer","tech",n,r,W["mer"])
a("mer","lead","Toto Wolff","Team Principal and CEO",RF)
for n,r in [("John Owen","Car Design Director"),("Giacomo Tortora","Engineering Director"),("Ashley Way","Chief Engineer, Car Design"),("Richard Pattinson","Chief Engineer, Car Design")]:a("mer","design",n,r,W["mer"])
a("mer","aero","Jarrod Murphy","Aerodynamics Director",W["mer"]);a("mer","perf","David Nelson","Performance Director",W["mer"])
a("mer","race","Andrew Shovlin","Trackside Engineering Director",RF);a("mer","race","Ron Meadows","Sporting Director",RF);a("mer","race","Simon Cole","Chief Engineer, Trackside",RF)
a("mer","race","Peter Bonnington","Head of Race Engineering; race engineer to Antonelli",MM);a("mer","race","Marcus Dudley","Senior race engineer to Russell",MM)
a("mer","pu","Hywel Thomas","Managing Director, Power Unit",W["mer"]);a("mer","pu","Lorenzo Sassi","Engineering Director, Power Unit",W["mer"])
# Ferrari
a("fer","lead","Frédéric Vasseur","Team Principal",IMS);a("fer","lead","Jérôme d'Ambrosio","Deputy Team Principal",IMS)
a("fer","tech","Loïc Serra","Technical Director, Chassis",W["fer"]);a("fer","tech","Rory Byrne","Technical Consultant",W["fer"])
a("fer","design","Fabio Montecchi","Chief Project Engineer",W["fer"]);a("fer","design","Corrado Onorato","Chief Designer, New Car",W["fer"])
a("fer","aero","Diego Tondi","Head of Aerodynamics",W["fer"]);a("fer","aero","Franck Sanchez","Head of Aerodynamic Development",W["fer"])
a("fer","perf","Marco Adurno","Head of Vehicle Performance",W["fer"])
a("fer","race","Diego Ioverno","Sporting Director",IMS);a("fer","race","Bryan Bozzi","Race engineer to Leclerc",MM)
a("fer","race","Not confirmed","Race engineer to Hamilton (Riccardo Adami moved to the Driver Academy before the season)",HAM)
a("fer","pu","Enrico Gualtieri","Technical Director, Power Unit",W["fer"])
# Red Bull
a("rbr","lead","Laurent Mekies","CEO and Team Principal",EK);a("rbr","tech","Pierre Waché","Technical Director",W["rbr"])
a("rbr","design","Paul Monaghan","Chief Engineer, Car Engineering",W["rbr"]);a("rbr","design","Craig Skinner","Chief Designer",W["rbr"])
a("rbr","design","Jerome Lafarge","Chief Designer, Composites and Structures",W["rbr"]);a("rbr","design","Edward Aveling","Chief Designer, Mechanical and Systems",W["rbr"])
a("rbr","aero","Enrico Balbo","Head of Aerodynamics",W["rbr"]);a("rbr","aero","Craig Dear","Head of Aerodynamics Development",W["rbr"])
a("rbr","perf","Ben Waterhouse","Head of Performance Engineering",W["rbr"]);a("rbr","perf","Alistair Brizell","Head of Vehicle Performance",W["rbr"])
a("rbr","race","Gianpiero Lambiase","Head of racing and race engineer to Verstappen; joins McLaren as Chief Racing Officer for 2027",LAMB)
a("rbr","race","Richard Wood","Race engineer to Hadjar",MM);a("rbr","race","Hannah Schmitz","Head of Strategy",EK)
a("rbr","race","Steve Knowles","Acting Head of Sporting",LAMB);a("rbr","race","Richard Wolverson","Head of Race Team Operations",LAMB)
a("rbr","pu","Ben Hodgkinson","Technical Director, Power Unit (Red Bull Ford)",W["rbr"])
# McLaren
a("mcl","lead","Zak Brown","CEO, McLaren Racing",IMS);a("mcl","lead","Andrea Stella","Team Principal",IMS)
a("mcl","tech","Peter Prodromou","Technical Director, Aerodynamics",IMS);a("mcl","tech","Mark Temple","Technical Director, Performance",IMS)
a("mcl","tech","Mark Ingham","Technical Director, Engineering Delivery (from October 2026, replacing Neil Houldey)",ING)
a("mcl","design","Rob Marshall","Chief Designer",W["mcl"])
a("mcl","race","Will Joseph","Director of Race Engineering; race engineer to Norris",MM);a("mcl","race","Tom Stallard","Race engineer to Piastri",MM)
# Racing Bulls
a("rb","lead","Peter Bayer","CEO",IMS);a("rb","lead","Alan Permane","Team Principal",IMS)
a("rb","tech","Tim Goss","Chief Technical Officer",W["rb"]);a("rb","tech","Dan Fallows","Technical Director",EK)
a("rb","tech","Guillaume Cattelani","Deputy Technical Director, Performance",W["rb"]);a("rb","tech","Andrea Landi","Deputy Technical Director, Car Design",W["rb"])
a("rb","design","Paolo Marabini","Chief Designer",W["rb"]);a("rb","perf","Guillaume Dezoteux","Head of Vehicle Performance",W["rb"])
a("rb","aero","Guru Johl","Head of Aerodynamics",W["rb"]);a("rb","aero","Tom Coughlan","Chief Aerodynamicist",W["rb"])
a("rb","race","Marco Perrone","Head of Sporting Direction",IMS);a("rb","race","Alexandre Iliopoulos","Race engineer to Lawson",MM);a("rb","race","Pierre Hamelin","Race engineer to Lindblad",MM)
a("rb","pu","Ben Hodgkinson","Technical Director, Power Unit (Red Bull Ford, shared)",W["rb"])
# Alpine
a("alp","lead","Flavio Briatore","Executive Advisor",IMS);a("alp","lead","Steve Nielsen","Managing Director",IMS)
a("alp","tech","David Sanchez","Executive Technical Director",W["alp"]);a("alp","tech","Joe Burnell","Technical Director, Engineering",W["alp"]);a("alp","tech","Ciaron Pilbeam","Technical Director, Performance",W["alp"])
for n,r in [("Simon Virrill","Chief Engineer, Technical"),("Steve Booth","Chief Engineer, Car Design"),("Jacopo Fantoni","Deputy Chief Engineer"),("Benjamin Norton","Head of Engineering")]:a("alp","design",n,r,W["alp"])
a("alp","perf","Vin Dhanani","Head of Vehicle Performance",W["alp"])
a("alp","aero","Kristopher Midgley","Head of Aerodynamics",W["alp"]);a("alp","aero","Michael Broadhurst","Chief Aerodynamicist",W["alp"])
a("alp","race","Dave Greenwood","Racing Director",IMS);a("alp","race","Ian Pearce","Operations Director",IMS)
a("alp","race","Josh Peckett","Race engineer to Gasly",MM);a("alp","race","Stuart Barlow","Race engineer to Colapinto",MM)
# Haas
a("has","lead","Ayao Komatsu","Team Principal",IMS);a("has","lead","Joe Custer","Chief Operating Officer",IMS)
a("has","tech","Andrea De Zordo","Technical Director",W["has"]);a("has","perf","Damien Brayshaw","Performance Director",W["has"])
a("has","design","Tom Coupland","Chief Designer",W["has"]);a("has","design","Jonathan Heal","Deputy Chief Designer",W["has"])
a("has","aero","Davide Paganelli","Head of Aerodynamics",W["has"]);a("has","aero","Rhodri Moseley","Chief Aerodynamicist",W["has"])
a("has","race","Ronan O'Hare","Race engineer to Bearman",MM);a("has","race","Laura Müller","Race engineer to Ocon",MM)
# Audi
a("aud","lead","Mattia Binotto","Head of the Audi F1 Project",W["aud"]);a("aud","lead","Jonathan Wheatley","Team Principal",IMS)
a("aud","tech","James Key","Technical Director",W["aud"]);a("aud","tech","Iain Bomphray","Head of Research and Development",W["aud"])
a("aud","perf","Stefano Sordo","Performance Director",W["aud"]);a("aud","perf","Andrea Ferrarelli","Deputy Head of Vehicle Performance",W["aud"])
a("aud","design","Eric Gandelin","Chief Designer, Chassis",W["aud"]);a("aud","design","Stefano Sangiorgi","Chief Designer, Powertrain Integration",W["aud"])
a("aud","aero","Alessandro Cinelli","Head of Aerodynamics",W["aud"]);a("aud","aero","Tony Salter","Chief Aerodynamicist",W["aud"])
a("aud","race","Steven Petrik","Race engineer to Hülkenberg",MM);a("aud","race","Jose Manuel López","Race engineer to Bortoleto",MM)
a("aud","pu","Stefan Dreyer","Chief Technical Officer, Power Unit",W["aud"])
# Williams
a("wil","lead","James Vowles","Team Principal",IMS)
a("wil","tech","Pat Fry","Chief Technical Officer",W["wil"]);a("wil","tech","Matt Harman","Technical Director, Engineering",W["wil"])
for n,r in [("Angelos Tsiaparas","Chief Engineer"),("Steve Winstanley","Chief Engineer, Composites and Structures"),("Fabrice Moncade","Chief Engineer, Vehicle Dynamics and Computer Science"),("Jonathan Carter","Deputy Chief Designer")]:a("wil","design",n,r,W["wil"])
a("wil","perf","Richard Frith","Head of Performance Systems",W["wil"])
a("wil","aero","Adam Kenyon","Head of Aerodynamics",W["wil"]);a("wil","aero","Juan Molina","Chief Aerodynamicist",W["wil"])
a("wil","race","James Urwin","Race engineer to Albon",MM);a("wil","race","Gaëtan Jago","Race engineer to Sainz",MM)
# Aston Martin
a("ast","lead","Adrian Newey","Team Principal",W["ast"]);a("ast","lead","Andy Cowell","Chief Strategy Officer",W["ast"])
a("ast","tech","Enrico Cardile","Chief Technical Officer",W["ast"]);a("ast","tech","Bob Bell","Executive Director, Technical",W["ast"])
a("ast","design","Luca Furbatto","Engineering Director",W["ast"]);a("ast","design","Duncan Elliott","Chief Designer",W["ast"])
a("ast","perf","Marco Fainello","Performance Director",W["ast"]);a("ast","perf","Tim Wright","Deputy Performance Director",W["ast"]);a("ast","perf","Giles Wood","Simulation and Vehicle Modelling Director",W["ast"])
a("ast","aero","Eric Blandin","Aerodynamics Director",W["ast"])
a("ast","race","Andrew Vizard","Race engineer to Alonso",MM);a("ast","race","Gary Gannon","Race engineer to Stroll",MM)
a("ast","pu","Tetsushi Kakuda","Large Project Leader, Honda power unit",W["ast"])
# Cadillac
a("cad","lead","Graeme Lowdon","Team Principal",IMS);a("cad","lead","Rob White","Chief Operating Officer",IMS)
a("cad","tech","Nick Chester","Chief Technical Officer",W["cad"]);a("cad","tech","Pat Symonds","Executive Engineering Consultant",W["cad"])
a("cad","design","John McQuilliam","Chief Designer",W["cad"]);a("cad","design","Rob Stubbings","Deputy Chief Designer",W["cad"])
a("cad","perf","James Knapton","Head of Performance Analytics",W["cad"])
a("cad","aero","Jon Tomlinson","Head of Aerodynamics",W["cad"]);a("cad","aero","Simon Dodman","Chief Engineer, Aerodynamics",W["cad"])
a("cad","race","Peter Crolla","Race Team Manager",IMS);a("cad","race","John Howard","Race engineer to Bottas",MM);a("cad","race","Carlo Pasetti","Race engineer to Pérez",MM)
q=lambda s:"null" if s is None else "'"+s.replace("'","''")+"'"
print("create table if not exists public.people(id bigserial primary key, team_id text not null, func text not null, name text not null, role text not null, source text, sort int);")
print("alter table public.people enable row level security; do $$ begin if not exists (select 1 from pg_policies where tablename='people' and policyname='public read') then create policy \"public read\" on public.people for select using (true); end if; end $$; grant select on public.people to anon, authenticated;")
print("truncate public.people restart identity;")
print("insert into public.people(team_id,func,name,role,source,sort) values\n"+",\n".join(f"({q(t)},{q(f)},{q(n)},{q(r)},{q(s)},{i})" for i,(t,f,n,r,s,_) in enumerate(P))+";")
