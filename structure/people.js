// أصحاب المناصب. هذا الملف وحده يتغير عند تعديل اسم أو إضافة صورة.
// n: الاسم، d: الدفعة، img: الصورة (رمزية الآن، وتُبدل بمسار الصورة الحقيقية)، v: النائب أو النائبة، f: 1 للطالبة فتظهر المسميات بالتأنيث، tg: معرّف تلغرام (اختياري)
const PEOPLE={
pres:{n:'فيصل محمد فضل المولى جبارة الله',d:'الدفعة 31',img:'img/people/student-m.jpg'},
vice:{n:'عبدالسلام بدر الدين إدريس',d:'الدفعة 32',img:'img/people/student-m.jpg'},
sec:{n:'عُباده أحمد عبدالوهاب',d:'الدفعة 33',img:'img/people/student-m.jpg'},
gsec:{n:'هادية عامر عبدالمنعم محمد',d:'الدفعة 31',img:'img/people/student-n.jpg',f:1},
media:{n:'نورة محمود أحمد شرفي',d:'الدفعة 31',img:'img/people/student-w.jpg',f:1,v:{n:'حسام حاتم عوض الله',d:'الدفعة 33',img:'img/people/student-m.jpg'}},
env:{n:'مناسك عبدالرحيم أبكر إبراهيم',d:'الدفعة 32',img:'img/people/student-w.jpg',f:1,v:{n:'فاطمة دينق وول ميان',d:'الدفعة 32',img:'img/people/student-w.jpg',f:1}},
pr:{n:'مجتبى ناجي وداعة الله بخيت',d:'الدفعة 33',img:'img/people/student-m.jpg',v:{n:'باسل صلاح دفع الله البشرى',d:'الدفعة 32',img:'img/people/student-m.jpg'}},
fin:{n:'سامي نصر الدين علي',d:'الدفعة 33',img:'img/people/student-m.jpg',v:{n:'عبدالرحيم طارق فضل الله',d:'الدفعة 33',img:'img/people/student-m.jpg'}},
sport:{n:'وائل محجوب عبد القادر الدخري',d:'الدفعة 31',img:'img/people/student-m.jpg',v:{n:'أحمد عماد أحمد عبدالمجيد',d:'الدفعة 33',img:'img/people/student-m.jpg'}},
acad:{n:'عمار محمد أحمد إدريس',d:'الدفعة 33',img:'img/people/student-m.jpg',v:{n:'غفران حمدي عبده حسن',d:'الدفعة 33',img:'img/people/student-w.jpg',f:1}},
tech:{n:'محمد معتصم علي أحمد',d:'الدفعة 33',img:'img/people/student-m.jpg',v:{n:'يقين عبد الحليم أبو القاسم أحمد',d:'الدفعة 31',img:'img/people/student-w.jpg',f:1}},
cult:{n:'لينة محمد محمدخير',d:'الدفعة 33',img:'img/people/student-w.jpg',f:1,v:{n:'رغد صلاح الدين خليفة سيد',d:'الدفعة 31',img:'img/people/student-w.jpg',f:1}},
soc:{n:'نون عبدالمجيد علي أحمد',d:'الدفعة 31',img:'img/people/student-w.jpg',f:1,v:{n:'بخيتة عمر محمد علي',d:'الدفعة 32',img:'img/people/student-w.jpg',f:1}}
};
