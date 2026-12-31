<div dir="rtl">

# איך מעלים שינויים לאתר

את הפקודות כותבים ב־Terminal של VS Code (בתפריט: Terminal ואז New Terminal), שורה אחרי שורה, עם Enter אחרי כל אחת.

בדוגמאות, `feature/my-change` הוא שם לדוגמה. במקומו כותבים שם קצר באנגלית, בלי רווחים.

## 1. פותחים branch חדש

עושים את זה לפני שמתחילים לשנות קוד. branch הוא עותק עבודה נפרד, שלא משפיע על האתר החי.

</div>

```powershell
git switch main
git pull
git switch -c feature/my-change
```

<div dir="rtl">

## 2. משנים ובודקים במחשב

</div>

```powershell
npm start
```

<div dir="rtl">

פותחים בדפדפן את http://localhost:5173/gym/ ובודקים שהכול עובד. כדי לעצור לוחצים Ctrl+C.

## 3. עושים commit

commit שומר את השינויים במחשב שלך.

</div>

```powershell
git status
git add .
git commit -m "What I changed"
```

<div dir="rtl">

- השורה הראשונה מראה אילו קבצים השתנו.
- השורה השנייה בוחרת את כל השינויים.
- השורה השלישית שומרת אותם. בין המירכאות כותבים בקצרה מה השתנה.

## 4. עושים push

push מעלה את ה־commit ל־GitHub. האתר החי עדיין לא משתנה.

</div>

```powershell
git push -u origin feature/my-change
```

<div dir="rtl">

## 5. פותחים pull request

pull request הוא בקשה להכניס את השינויים ל־main. עושים את זה באתר של GitHub:

1. נכנסים אל https://github.com/tomerxx/gym
2. לוחצים על **Compare & pull request**.
3. כותבים כותרת קצרה ולוחצים על **Create pull request**.

## 6. עושים merge, והאתר מתעדכן

1. באותו עמוד לוחצים על **Merge pull request** ואז על **Confirm merge**.
2. מחכים דקה או שתיים, עד ש־Cloudflare מסיים לפרסם. ליד ה־commit ב־GitHub מופיע סימן ירוק.
3. פותחים את https://gym.tomerxx.workers.dev/ ומרעננים עם Ctrl+F5.

## 7. מעדכנים את המחשב

אחרי ה־merge מביאים את הגרסה החדשה למחשב:

</div>

```powershell
git switch main
git pull
```

<div dir="rtl">

בשינוי הבא מתחילים שוב מסעיף 1.

## אם משהו לא עובד

- **לא ברור באיזה branch נמצאים:** מריצים `git status`. השם מופיע בשורה הראשונה.
- **כתוב nothing to commit:** אין שינויים חדשים, או שהקובץ לא נשמר. שומרים עם Ctrl+S ומנסים שוב.
- **האתר לא השתנה:** בודקים שנעשה merge ושיש סימן ירוק ב־Actions.

</div>
