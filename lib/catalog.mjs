export const statuses={available:'זמין',reserved:'משוריין',sold:'נמכר'};export const money=n=>'₪'+Number(n).toLocaleString('he-IL');
export const inventory=[
['sofa','ספה פינתית אפורה',1300,600,5,'ריהוט',['sofa.jpg','sofa2.jpg']],
['tv','טלוויזיה',1000,400,5,'חשמל',['tv.jpg']],
['soundbar','סאונדבר',600,200,3,'חשמל',['soundbar.jpg']],
['fridge','מקרר',1200,300,5,'חשמל',['fridge.jpg']],
['oven','תנור',1000,250,5,'חשמל',['oven.jpg']],
['induction','כירת אינדוקציה',1200,400,5,'חשמל',[]],
['table','שולחן אוכל',600,250,7,'ריהוט',['dining.jpg']],
['chairs','כיסאות',600,200,7,'ריהוט',['chairs.jpg']],
['desk','שולחן מחשב',200,70,1,'ריהוט',['desk.jpg']],
['cabinet','ארונית',250,100,1,'ריהוט',[]],
['armchair','כורסה',300,50,7,'ריהוט',[]],
['wheels','כזה על גלגלים',250,100,7,'אחר',[]],
['bed','מיטה + מזרן',3500,750,5,'ריהוט',[]],
['wardrobe','ארון',300,100,6,'ריהוט',[]],
['washer','מכונת כביסה',1000,200,5,'חשמל',[]]
].map(([id,name,original_price,price,age,category,photos],position)=>({id,name,original_price,price,age,category,photos,position}));
