with f as (insert into fiches(titre) values('Andouillé – Martigné') returning id),
c as (insert into circuits(fiche_id,rang,km,denivele,openrunner_url,roadbook) select id,1,62,474,'https://www.openrunner.com/route-details/3017069',
'Changé, St Jean s/Mayenne, Andouillé, St Germain le Guillaume, La Bigotière, Placé, Alexain, St Germain d’Anxure, Martigné, La Bazouge des Alleux, Challon du Maine, Montflours, St Jean s/Mayenne, Changé.' from f)
insert into evenements(date,heure_depart,fiche_id,publie) select '2027-01-03','09:00',id,true from f;
