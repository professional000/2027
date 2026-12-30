
import { createClient } from
'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL =
'https://bdscfyxdafggzlpnzbql.supabase.co';

// உன்னுடைய Publishable Key-ஐ இங்கே paste செய்.
const SUPABASE_KEY = 'sb_publishable_6sUqNHg5oY7OcGTFgVL5OQ_DZeB3WEe';

const supabase = createClient(SUPABASE_URL,SUPABASE_KEY);

const $ = id => document.getElementById(id);

let user = null;
let month = 0;
let selectedDate = '2027-01-01';
let entries = {};
let newPhotos = [];
let design = JSON.parse(
 localStorage.getItem('diaryDesign') || '{}'
);

const months = [
 'January','February','March','April',
 'May','June','July','August',
 'September','October','November','December'
];

function message(id,text) {
 $(id).textContent = text;
}

function keyDate(y,m,d) {
 return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}

async function login() {
 const email = $('email').value.trim();
 const password = $('password').value;

 const {data,error} = await supabase.auth.signInWithPassword({
  email,password
 });

 if(error) return message('authMessage',error.message);

 user = data.user;
 await openApp();
}


async function signup() {
  const email = $('email').value.trim();
  const password = $('password').value;

  if (password.length < 8) {
    return message(
      'authMessage',
      'Password குறைந்தது 8 எழுத்துகள் இருக்க வேண்டும்.'
    );
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: 'https://professional000.github.io/2027/'
    }
  });

  if (error) {
    return message('authMessage', error.message);
  }

  if (data.session) {
    user = data.user;
    await openApp();
  } else {
    message(
      'authMessage',
      'Gmail Confirmation Link-ஐ திறந்து Email Verify செய்யுங்கள்.'
    );
  }
}


async function openApp() {
 $('loginBox').hidden = true;
 $('app').hidden = false;

 $('todayText').textContent =
 new Date().toLocaleDateString('en-IN');

 await loadEntries();
 renderCalendar();
 await loadEntry(selectedDate);
 applyDesign();
}

async function loadEntries() {
 const {data,error} = await supabase
  .from('diary_entries')
  .select('*')
  .gte('entry_date','2027-01-01')
  .lte('entry_date','2027-12-31');

 if(error) {
  message('saveMessage',error.message);
  return;
 }

 entries = {};
 (data || []).forEach(e => entries[e.entry_date] = e);
}

function renderCalendar() {
 $('monthTitle').textContent = months[month]+' 2027';

 const grid = $('calendar');
 grid.innerHTML = '';

 const first = new Date(2027,month,1).getDay();
 const total = new Date(2027,month+1,0).getDate();

 for(let i=0;i<first;i++) {
  const blank=document.createElement('div');
  grid.append(blank);
 }

 const now = new Date();
 const todayKey =
 `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;

 for(let d=1;d<=total;d++) {
  const k=keyDate(2027,month,d);
  const btn=document.createElement('button');

  btn.textContent=d;
  btn.className='day';

  if(k===todayKey) btn.classList.add('today');
  if(k===selectedDate) btn.classList.add('selected');
  if(entries[k]) btn.classList.add('saved');

  btn.onclick=()=>selectDate(k);
  grid.append(btn);
 }

 document.documentElement.style.setProperty(
  '--month-bg',
  design['month'+month] ? `url("${design['month'+month]}")` : 'none'
 );
}

async function selectDate(k) {
 selectedDate=k;
 month=Number(k.slice(5,7))-1;

 renderCalendar();
 await loadEntry(k);
 $('diaryPanel').scrollIntoView({behavior:'smooth'});
}

async function loadEntry(k) {
 $('entryDate').value=k;
 $('note').value=entries[k]?.note || '';
 $('mood').value=entries[k]?.mood || '';

 newPhotos=[];
 $('photoPreview').innerHTML='';

 for(const path of (entries[k]?.photo_paths || [])) {
  const {data,error}=await supabase.storage
   .from('diary-photos')
   .createSignedUrl(path,3600);

  if(!error) {
   const img=document.createElement('img');
   img.src=data.signedUrl;
   $('photoPreview').append(img);
  }
 }
}

async function compressPhoto(file) {
 const bitmap=await createImageBitmap(file);
 const canvas=document.createElement('canvas');

 const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.round(bitmap.width*scale);
 canvas.height=Math.round(bitmap.height*scale);

 const ctx=canvas.getContext('2d');
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);

 let quality=.8;
 let blob=await new Promise(resolve =>
  canvas.toBlob(resolve,'image/jpeg',quality)
 );

 while(blob.size>100*1024 && quality>.3) {
  quality-=.1;
  blob=await new Promise(resolve =>
   canvas.toBlob(resolve,'image/jpeg',quality)
  );
 }

 return new File([blob],'photo.jpg',{type:'image/jpeg'});
}

async function saveDiary() {
 const date=$('entryDate').value;

 if(!date || !date.startsWith('2027-'))
  return message('saveMessage','2027 தேதியைத் தேர்வு செய்.');

 try {
  let paths=entries[date]?.photo_paths || [];

  if(paths.length+newPhotos.length>4)
   throw new Error('ஒரு நாளுக்கு அதிகபட்சம் 4 photos மட்டுமே.');

  for(const file of newPhotos) {
   const compressed=await compressPhoto(file);
   const path=`${user.id}/2027/${date}/${crypto.randomUUID()}.jpg`;

   const {error}=await supabase.storage
    .from('diary-photos')
    .upload(path,compressed,{contentType:'image/jpeg'});

   if(error) throw error;
   paths.push(path);
  }

  const {error}=await supabase
   .from('diary_entries')
   .upsert({
    user_id:user.id,
    entry_date:date,
    note:$('note').value,
    mood:$('mood').value,
    photo_paths:paths,
    updated_at:new Date().toISOString()
   },{onConflict:'user_id,entry_date'});

  if(error) throw error;

  message('saveMessage','Diary saved successfully ❤️');

  newPhotos=[];
  await loadEntries();
  renderCalendar();
  await loadEntry(date);

 } catch(e) {
  message('saveMessage',e.message);
 }
}

async function deleteDiary() {
 const date=$('entryDate').value;
 const entry=entries[date];

 if(!entry) return message('saveMessage','Entry இல்லை.');

 if(!confirm('இந்த diary-ஐ delete செய்யவா?')) return;

 if(entry.photo_paths?.length) {
  await supabase.storage.from('diary-photos')
   .remove(entry.photo_paths);
 }

 const {error}=await supabase
  .from('diary_entries')
  .delete()
  .eq('user_id',user.id)
  .eq('entry_date',date);

 if(error) return message('saveMessage',error.message);

 await loadEntries();
 renderCalendar();
 await loadEntry(date);
 message('saveMessage','Deleted.');
}

function readImage(file) {
 return new Promise(resolve=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.readAsDataURL(file);
 });
}

function applyDesign() {
 if(design.home) $('homePhoto').src=design.home;
 if(design.logo) {
  document.querySelector('.logo').style.backgroundImage=`url("${design.logo}")`;
  document.querySelector('.logo').style.backgroundSize='cover';
 }
 renderCalendar();
}

function showInfo(page) {
 $('diaryPanel').hidden=page!=='diary';
 $('infoPanel').hidden=page==='diary';

 const details={
  holidays:['Government Holidays','அதிகாரப்பூர்வ 2027 விடுமுறை பட்டியல் இணைக்கப்பட வேண்டியுள்ளது.'],
  rasi:['Daily Rasi Palan','சரிபார்க்கப்பட்ட தினசரி ராசி பலன் தரவு இன்னும் இணைக்கப்படவில்லை.'],
  panchangam:['Panchangam','சரியான பஞ்சாங்கத் தகவலுக்கு தேதி மற்றும் இருப்பிட அடிப்படையிலான தரவு இணைக்கப்பட வேண்டும்.']
 };

 if(page!=='diary') {
  $('infoPanel').innerHTML=
   `<h2>${details[page][0]}</h2><p>${details[page][1]}</p>`;
 }
}

$('loginBtn').onclick=login;
$('signupBtn').onclick=signup;
$('saveBtn').onclick=saveDiary;
$('deleteBtn').onclick=deleteDiary;

$('prevMonth').onclick=()=>{
 month=(month+11)%12;
 renderCalendar();
};

$('nextMonth').onclick=()=>{
 month=(month+1)%12;
 renderCalendar();
};

$('todayBtn').onclick=()=>{
 const now=new Date();
 const k=keyDate(2027,now.getMonth(),now.getDate());
 selectDate(k.startsWith('2027-')?k:'2027-01-01');
};

$('entryDate').onchange=e=>selectDate(e.target.value);

$('photos').onchange=e=>{
 newPhotos=Array.from(e.target.files).slice(0,4);
 $('photoPreview').innerHTML='';

 newPhotos.forEach(file=>{
  const img=document.createElement('img');
  img.src=URL.createObjectURL(file);
  $('photoPreview').append(img);
 });
};

document.querySelectorAll('.quick button').forEach(btn=>{
 btn.onclick=()=>showInfo(btn.dataset.page);
});

$('logoUpload').onchange=async e=>{
 if(e.target.files[0]) {
  design.logo=await readImage(e.target.files[0]);
  localStorage.setItem('diaryDesign',JSON.stringify(design));
  applyDesign();
 }
};

$('homeUpload').onchange=async e=>{
 if(e.target.files[0]) {
  design.home=await readImage(e.target.files[0]);
  localStorage.setItem('diaryDesign',JSON.stringify(design));
  applyDesign();
 }
};

months.forEach((m,i)=>{
 const option=document.createElement('option');
 option.value=i;
 option.textContent=m;
 $('backgroundMonth').append(option);
});

$('backgroundUpload').onchange=async e=>{
 if(e.target.files[0]) {
  const m=$('backgroundMonth').value;
  design['month'+m]=await readImage(e.target.files[0]);
  localStorage.setItem('diaryDesign',JSON.stringify(design));
  applyDesign();
 }
};

$('logoutBtn').onclick=async()=>{
 await supabase.auth.signOut();
 user=null;
 $('app').hidden=true;
 $('loginBox').hidden=false;
};

async function start() {
 if(SUPABASE_KEY.includes('PASTE_')) {
  message('authMessage','app.js-ல் Publishable Key சேர்க்கவும்.');
  return;
 }

 const {data:{session}}=await supabase.auth.getSession();

 if(session) {
  user=session.user;
  await openApp();
 }
}

if('serviceWorker' in navigator) {
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

start();
