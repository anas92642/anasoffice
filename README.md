# Anas Office Management System (Vercel)

## 0. Purana data bachayein
Chrome mein PURANI website kholein aur "Backup" se JSON file download karein. Ye file GitHub par upload NA karein.

## 1. GitHub
github.com par account banayein > New repository > **Private**.
"uploading an existing file" par click karke is folder ke ANDAR ki tamam files aur `public` folder drag karein > Commit.

## 2. Vercel
vercel.com par GitHub se login karein > Add New > Project > repository Import karein > Deploy.
(Pehli deploy ke baad website error degi, kyunke database abhi nahi hai. Ye theek hai.)

## 3. Database
Project > Storage > Create Database > Neon (Postgres) > project se connect karein.
Is se DATABASE_URL khud set ho jata hai.

## 4. Environment Variables (Project > Settings)
- `SECRET_KEY` : koi lambi random line (40+ characters)
- `ADMIN_PASSWORD` : aap ka mazboot login password

## 5. Redeploy
Deployments > latest > Redeploy. Phir website kholein, Username `Anas`, password wohi jo ADMIN_PASSWORD mein diya.
"Restore" se backup JSON upload karein.

## Password bhool jayein
Neon SQL Editor mein `DELETE FROM admin;` chalayein, ADMIN_PASSWORD badlein aur Redeploy karein.

## Apne computer par test
    pip install -r requirements.txt
    python server.py
http://127.0.0.1:5050 (Login: Anas / Anas007)
