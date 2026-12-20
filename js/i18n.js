/* i18n.js — γλώσσες του site πελάτη (ελληνικά, αγγλικά, γερμανικά, εβραϊκά, ρωσικά, ιταλικά).
   Κάθε γραμμή: [ελληνικό κείμενο, en, de, he, ru, it]. Το ελληνικό είναι και το «κλειδί».
   Κείμενα που αλλάζουν οι ιδιοκτήτες από την εφαρμογή μεταφράζονται μόνο αν υπάρχουν εδώ·
   αλλιώς εμφανίζονται όπως τα έγραψαν. */
(() => {
const LANGS = [
  { c: "el", n: "Ελληνικά", loc: "el-GR" },
  { c: "en", n: "English", loc: "en-GB" },
  { c: "de", n: "Deutsch", loc: "de-DE" },
  { c: "he", n: "עברית", loc: "he-IL", rtl: true },
  { c: "ru", n: "Русский", loc: "ru-RU" },
  { c: "it", n: "Italiano", loc: "it-IT" }
];
const CODES = LANGS.map(l => l.c);

const D = [
// ---------- μενού και εξώφυλλο ----------
["Κράτηση", "Book", "Buchen", "הזמנה", "Заказать", "Prenota"],
["Εκδρομές", "Tours", "Ausflüge", "טיולים", "Экскурсии", "Escursioni"],
["Το όχημα", "The vehicle", "Das Fahrzeug", "הרכב", "Автомобиль", "Il veicolo"],
["Τιμές", "Prices", "Preise", "מחירים", "Цены", "Prezzi"],
["Η κράτησή μου", "My booking", "Meine Buchung", "ההזמנה שלי", "Мой заказ", "La mia prenotazione"],
["Επικοινωνία", "Contact", "Kontakt", "צור קשר", "Контакты", "Contatti"],
["Κύρια", "Main", "Hauptmenü", "ראשי", "Главное меню", "Principale"],
["Κλείστε διαδρομή", "Book a ride", "Fahrt buchen", "הזמינו נסיעה", "Заказать поездку", "Prenota una corsa"],
["Τελική τιμή πριν κλείσετε", "Final price before you book", "Endpreis vor der Buchung", "מחיר סופי לפני ההזמנה", "Итоговая цена до бронирования", "Prezzo finale prima di prenotare"],
["Έως 20 επιβάτες με αποσκευές", "Up to 20 passengers with luggage", "Bis zu 20 Fahrgäste mit Gepäck", "עד 20 נוסעים עם מזוודות", "До 20 пассажиров с багажом", "Fino a 20 passeggeri con bagagli"],
["Επιβεβαίωση από τον οδηγό", "Confirmed by the driver", "Bestätigung durch den Fahrer", "אישור מהנהג", "Подтверждение от водителя", "Conferma dall'autista"],
["Από", "From", "Von", "מוצא", "Откуда", "Da"],
["Προς", "To", "Nach", "יעד", "Куда", "A"],
["Ημερομηνία", "Date", "Datum", "תאריך", "Дата", "Data"],
["Ώρα", "Time", "Uhrzeit", "שעה", "Время", "Ora"],
["Δείτε την τιμή", "See the price", "Preis ansehen", "לצפייה במחיר", "Узнать цену", "Vedi il prezzo"],
["Αεροδρόμιο, λιμάνι, διεύθυνση", "Airport, port, address", "Flughafen, Hafen, Adresse", "שדה תעופה, נמל, כתובת", "Аэропорт, порт, адрес", "Aeroporto, porto, indirizzo"],
["Πού πάτε;", "Where to?", "Wohin?", "לאן?", "Куда едете?", "Dove andate?"],
// ---------- πώς κλείνετε ----------
["Πώς κλείνετε", "How to book", "So buchen Sie", "איך מזמינים", "Как заказать", "Come prenotare"],
["Τέσσερα βήματα, όλα από το κινητό.", "Four steps, all from your phone.", "Vier Schritte, alles vom Handy aus.", "ארבעה צעדים, הכול מהנייד.", "Четыре шага, всё с телефона.", "Quattro passi, tutto dal telefono."],
["Χωρίς τηλεφωνήματα για προσφορά. Η τιμή βγαίνει από την πραγματική διαδρομή και τη βλέπετε αναλυτικά.", "No phone calls for a quote. The price comes from the actual route and you see every item.", "Keine Anrufe für ein Angebot. Der Preis ergibt sich aus der tatsächlichen Strecke, und Sie sehen jede Position.", "בלי שיחות טלפון להצעת מחיר. המחיר מחושב לפי המסלול האמיתי ומוצג לכם בפירוט.", "Не нужно звонить за расчётом. Цена считается по реальному маршруту, и вы видите её подробно.", "Nessuna telefonata per un preventivo. Il prezzo si basa sul percorso reale e lo vedete in dettaglio."],
["Βάζετε τη διαδρομή", "Enter your route", "Strecke eingeben", "מזינים את המסלול", "Укажите маршрут", "Inserite il percorso"],
["Αφετηρία, προορισμός και όσες στάσεις θέλετε. Ο χάρτης τη σχεδιάζει αμέσως.", "Start, destination and as many stops as you like. The map draws it instantly.", "Start, Ziel und beliebig viele Zwischenstopps. Die Karte zeichnet sie sofort.", "נקודת מוצא, יעד וכמה עצירות שתרצו. המפה משרטטת את המסלול מיד.", "Откуда, куда и сколько угодно остановок. Карта сразу покажет маршрут.", "Partenza, destinazione e tutte le fermate che volete. La mappa lo disegna subito."],
["Βλέπετε την τιμή", "See the price", "Preis sehen", "רואים את המחיר", "Смотрите цену", "Vedete il prezzo"],
["Αναλυτικό κόστος: χιλιόμετρα, ώρα, επιστροφή. Ό,τι βλέπετε, αυτό πληρώνετε.", "Itemised cost: kilometres, time, return trip. What you see is what you pay.", "Kosten im Detail: Kilometer, Uhrzeit, Rückfahrt. Sie zahlen genau, was Sie sehen.", "עלות מפורטת: קילומטרים, שעה, חזרה. מה שרואים זה מה שמשלמים.", "Подробная стоимость: километры, время, обратный путь. Платите ровно то, что видите.", "Costo dettagliato: chilometri, orario, ritorno. Pagate esattamente ciò che vedete."],
["Κάνετε την προκαταβολή", "Pay the deposit", "Anzahlung leisten", "משלמים מקדמה", "Вносите предоплату", "Versate l'acconto"],
["Κατάθεση στον λογαριασμό μας και ανεβάζετε φωτογραφία του καταθετηρίου.", "Transfer to our bank account and upload a photo of the receipt.", "Überweisung auf unser Konto, dann ein Foto des Belegs hochladen.", "העברה לחשבון הבנק שלנו והעלאת צילום של אישור ההעברה.", "Переведите на наш счёт и загрузите фото квитанции.", "Bonifico sul nostro conto e caricate una foto della ricevuta."],
["Παίρνετε επιβεβαίωση", "Get confirmation", "Bestätigung erhalten", "מקבלים אישור", "Получаете подтверждение", "Ricevete la conferma"],
["Ο οδηγός ειδοποιείται αμέσως, ελέγχει την κατάθεση και σας επιβεβαιώνει.", "The driver is notified at once, checks the payment and confirms.", "Der Fahrer wird sofort benachrichtigt, prüft die Zahlung und bestätigt.", "הנהג מקבל התראה מיד, בודק את ההעברה ומאשר לכם.", "Водитель сразу получает уведомление, проверяет оплату и подтверждает.", "L'autista viene avvisato subito, controlla il pagamento e conferma."],
// ---------- φόρμα κράτησης ----------
["Η διαδρομή σας, με την τιμή της.", "Your route, with its price.", "Ihre Strecke, mit Preis.", "המסלול שלכם, עם המחיר שלו.", "Ваш маршрут и его цена.", "Il vostro percorso, con il suo prezzo."],
["Διαδρομή", "Route", "Strecke", "מסלול", "Маршрут", "Percorso"],
["Στοιχεία", "Details", "Angaben", "פרטים", "Данные", "Dati"],
["Προκαταβολή", "Deposit", "Anzahlung", "מקדמה", "Предоплата", "Acconto"],
["Ολοκλήρωση", "Done", "Fertig", "סיום", "Готово", "Fine"],
["Αεροδρόμιο, λιμάνι, ξενοδοχείο, διεύθυνση", "Airport, port, hotel, address", "Flughafen, Hafen, Hotel, Adresse", "שדה תעופה, נמל, מלון, כתובת", "Аэропорт, порт, отель, адрес", "Aeroporto, porto, hotel, indirizzo"],
["Προορισμός", "Destination", "Ziel", "יעד", "Пункт назначения", "Destinazione"],
["+ Προσθήκη στάσης", "+ Add a stop", "+ Zwischenstopp hinzufügen", "+ הוספת עצירה", "+ Добавить остановку", "+ Aggiungi una fermata"],
["Ημερομηνία παραλαβής", "Pick-up date", "Abholdatum", "תאריך איסוף", "Дата подачи", "Data di partenza"],
["Ώρα παραλαβής", "Pick-up time", "Abholzeit", "שעת איסוף", "Время подачи", "Ora di partenza"],
["Επιβάτες", "Passengers", "Fahrgäste", "נוסעים", "Пассажиры", "Passeggeri"],
["Βαλίτσες", "Suitcases", "Koffer", "מזוודות", "Чемоданы", "Valigie"],
["Παιδικά καθίσματα", "Child seats", "Kindersitze", "מושבי ילדים", "Детские кресла", "Seggiolini"],
["Λιγότεροι επιβάτες", "Fewer passengers", "Weniger Fahrgäste", "פחות נוסעים", "Меньше пассажиров", "Meno passeggeri"],
["Περισσότεροι επιβάτες", "More passengers", "Mehr Fahrgäste", "יותר נוסעים", "Больше пассажиров", "Più passeggeri"],
["Λιγότερες βαλίτσες", "Fewer suitcases", "Weniger Koffer", "פחות מזוודות", "Меньше чемоданов", "Meno valigie"],
["Περισσότερες βαλίτσες", "More suitcases", "Mehr Koffer", "יותר מזוודות", "Больше чемоданов", "Più valigie"],
["Λιγότερα καθίσματα", "Fewer seats", "Weniger Sitze", "פחות מושבים", "Меньше кресел", "Meno seggiolini"],
["Περισσότερα καθίσματα", "More seats", "Mehr Sitze", "יותר מושבים", "Больше кресел", "Più seggiolini"],
["Θέλω και επιστροφή", "I also want a return trip", "Ich möchte auch eine Rückfahrt", "אני רוצה גם נסיעה חזרה", "Нужен и обратный путь", "Voglio anche il ritorno"],
["Ημερομηνία επιστροφής", "Return date", "Rückfahrtdatum", "תאריך חזרה", "Дата обратно", "Data del ritorno"],
["Ώρα επιστροφής", "Return time", "Rückfahrtzeit", "שעת חזרה", "Время обратно", "Ora del ritorno"],
["Ονοματεπώνυμο", "Full name", "Vor- und Nachname", "שם מלא", "Имя и фамилия", "Nome e cognome"],
["Κινητό", "Mobile phone", "Handynummer", "טלפון נייד", "Мобильный телефон", "Cellulare"],
["Email", "Email", "E-Mail", "אימייל", "Email", "Email"],
["69xx xxx xxx", "+44 7700 900123", "+49 151 23456789", "+972 50 123 4567", "+7 912 345 67 89", "+39 312 345 6789"],
["Αριθμός πτήσης ή πλοίου (προαιρετικό)", "Flight or ferry number (optional)", "Flug- oder Fährnummer (optional)", "מספר טיסה או מעבורת (לא חובה)", "Номер рейса или парома (необязательно)", "Numero di volo o traghetto (facoltativo)"],
["π.χ. A3 651", "e.g. A3 651", "z. B. A3 651", "לדוגמה LY 543", "напр. A3 651", "es. A3 651"],
["Σημειώσεις για τον οδηγό (προαιρετικό)", "Notes for the driver (optional)", "Hinweise für den Fahrer (optional)", "הערות לנהג (לא חובה)", "Заметки для водителя (необязательно)", "Note per l'autista (facoltativo)"],
["Όροφος, πινακίδα υποδοχής, ειδικές αποσκευές…", "Floor, name sign at arrivals, special luggage…", "Stockwerk, Namensschild bei Ankunft, Sondergepäck…", "קומה, שלט עם שם בהגעה, כבודה מיוחדת…", "Этаж, табличка с именем при встрече, особый багаж…", "Piano, cartello con il nome all'arrivo, bagagli speciali…"],
["Συμφωνώ ότι η κράτηση οριστικοποιείται με την προκαταβολή, η οποία επιστρέφεται για ακύρωση έως 48 ώρες πριν τη διαδρομή.", "I agree that the booking is final once the deposit is paid, and that the deposit is refunded for cancellations up to 48 hours before the trip.", "Ich bin einverstanden, dass die Buchung mit der Anzahlung verbindlich wird und die Anzahlung bei Stornierung bis 48 Stunden vor der Fahrt erstattet wird.", "אני מסכים/ה שההזמנה סופית עם תשלום המקדמה, והמקדמה מוחזרת בביטול עד 48 שעות לפני הנסיעה.", "Я согласен(на), что бронирование подтверждается предоплатой, которая возвращается при отмене не позднее чем за 48 часов до поездки.", "Accetto che la prenotazione sia definitiva con il versamento dell'acconto, rimborsabile in caso di cancellazione fino a 48 ore prima del viaggio."],
["Πίσω", "Back", "Zurück", "חזרה", "Назад", "Indietro"],
["Κράτηση και προκαταβολή", "Book and pay deposit", "Buchen und anzahlen", "הזמנה ותשלום מקדמה", "Забронировать с предоплатой", "Prenota e versa l'acconto"],
["Κωδικός κράτησης", "Booking code", "Buchungscode", "קוד הזמנה", "Код бронирования", "Codice di prenotazione"],
["Αντιγραφή", "Copy", "Kopieren", "העתקה", "Копировать", "Copia"],
["Καταθέστε το ποσό στον λογαριασμό και γράψτε τον κωδικό κράτησης στην αιτιολογία. Μετά ανεβάστε φωτογραφία του καταθετηρίου ή screenshot από το e-banking.", "Transfer the amount to the account and write the booking code as the payment reference. Then upload a photo of the receipt or a screenshot from your online banking.", "Überweisen Sie den Betrag auf das Konto und geben Sie den Buchungscode als Verwendungszweck an. Laden Sie dann ein Foto des Belegs oder einen Screenshot aus dem Online-Banking hoch.", "העבירו את הסכום לחשבון וכתבו את קוד ההזמנה בתיאור ההעברה. לאחר מכן העלו צילום של האישור או צילום מסך מהבנקאות המקוונת.", "Переведите сумму на счёт и укажите код бронирования в назначении платежа. Затем загрузите фото квитанции или скриншот из онлайн-банка.", "Versate l'importo sul conto indicando il codice di prenotazione nella causale. Poi caricate una foto della ricevuta o uno screenshot dell'home banking."],
["Ανεβάστε το καταθετήριο", "Upload the receipt", "Beleg hochladen", "העלאת אישור ההעברה", "Загрузите квитанцию", "Carica la ricevuta"],
["Φωτογραφία ή PDF, πατήστε ή σύρετε εδώ", "Photo or PDF, tap or drag here", "Foto oder PDF, hier tippen oder hineinziehen", "תמונה או PDF, הקישו או גררו לכאן", "Фото или PDF, нажмите или перетащите сюда", "Foto o PDF, tocca o trascina qui"],
["Θα το στείλω αργότερα", "I'll send it later", "Ich sende ihn später", "אשלח מאוחר יותר", "Отправлю позже", "Lo invierò più tardi"],
["Αποστολή καταθετηρίου", "Send receipt", "Beleg senden", "שליחת האישור", "Отправить квитанцию", "Invia la ricevuta"],
["Εκτίμηση απόστασης", "Estimated distance", "Geschätzte Entfernung", "מרחק משוער", "Примерное расстояние", "Distanza stimata"],
// ---------- εκδρομές, όχημα, τιμές, κράτησή μου, υποσέλιδο ----------
["Έτοιμες εκδρομές για όλη την ομάδα.", "Ready-made day trips for the whole group.", "Fertige Ausflüge für die ganze Gruppe.", "טיולים מוכנים לכל הקבוצה.", "Готовые экскурсии для всей группы.", "Escursioni pronte per tutto il gruppo."],
["Πηγαίνουμε, περιμένουμε όσο χρειάζεστε και σας φέρνουμε πίσω. Η τιμή είναι για όλο το όχημα.", "We drive you there, wait as long as you need and bring you back. The price is for the whole vehicle.", "Wir fahren hin, warten so lange wie nötig und bringen Sie zurück. Der Preis gilt für das ganze Fahrzeug.", "אנחנו מסיעים אתכם, מחכים כמה שצריך ומחזירים אתכם. המחיר הוא לכל הרכב.", "Отвезём, подождём сколько нужно и привезём обратно. Цена за весь автомобиль.", "Vi accompagniamo, aspettiamo quanto serve e vi riportiamo indietro. Il prezzo è per l'intero veicolo."],
["Το minibus 20 θέσεων", "The 20-seat minibus", "Der Kleinbus mit 20 Sitzen", "המיניבוס בן 20 המקומות", "Микроавтобус на 20 мест", "Il minibus da 20 posti"],
["Ξέρετε το κόστος πριν ξεκινήσετε.", "Know the cost before you set off.", "Sie kennen die Kosten vor der Abfahrt.", "יודעים את העלות לפני שיוצאים.", "Вы знаете стоимость заранее.", "Conoscete il costo prima di partire."],
["Ενδεικτικές τιμές για ημερήσια διαδρομή, ολόκληρο το όχημα, όχι ανά άτομο. Πατήστε μία για να τη δείτε στον χάρτη.", "Sample daytime prices for the whole vehicle, not per person. Tap one to see it on the map.", "Beispielpreise für Fahrten am Tag, für das ganze Fahrzeug, nicht pro Person. Tippen Sie auf eine Fahrt, um sie auf der Karte zu sehen.", "מחירים לדוגמה לנסיעה ביום, לכל הרכב ולא לאדם. הקישו על אחד כדי לראות אותו במפה.", "Примерные дневные цены за весь автомобиль, не за человека. Нажмите на маршрут, чтобы увидеть его на карте.", "Prezzi indicativi per corse di giorno, per l'intero veicolo e non a persona. Toccatene uno per vederlo sulla mappa."],
["Δείτε πού βρίσκεται η κράτησή σας.", "Check the status of your booking.", "Sehen Sie den Stand Ihrer Buchung.", "בדקו את מצב ההזמנה שלכם.", "Узнайте статус вашего бронирования.", "Controllate lo stato della prenotazione."],
["Κινητό που δώσατε", "Mobile number you gave", "Angegebene Handynummer", "מספר הנייד שמסרתם", "Указанный мобильный номер", "Cellulare indicato"],
["Αναζήτηση", "Search", "Suchen", "חיפוש", "Найти", "Cerca"],
["Βάλτε τον κωδικό που πήρατε στην κράτηση και το κινητό σας. Από εδώ μπορείτε να ανεβάσετε και το καταθετήριο αν δεν το στείλατε.", "Enter the code you received when booking and your mobile number. You can also upload the receipt here if you haven't sent it.", "Geben Sie den Buchungscode und Ihre Handynummer ein. Hier können Sie auch den Beleg hochladen, falls Sie ihn noch nicht gesendet haben.", "הזינו את הקוד שקיבלתם בהזמנה ואת מספר הנייד. מכאן אפשר גם להעלות את אישור ההעברה אם עדיין לא שלחתם.", "Введите код бронирования и номер мобильного. Здесь же можно загрузить квитанцию, если вы её ещё не отправили.", "Inserite il codice ricevuto con la prenotazione e il cellulare. Da qui potete anche caricare la ricevuta se non l'avete inviata."],
["Μεταφορές με minibus 20 θέσεων από την Αθήνα σε όλη την Ελλάδα.", "Transfers by 20-seat minibus from Athens to all of Greece.", "Transfers im Kleinbus mit 20 Sitzen von Athen in ganz Griechenland.", "הסעות במיניבוס בן 20 מקומות מאתונה לכל רחבי יוון.", "Трансферы на микроавтобусе на 20 мест из Афин по всей Греции.", "Transfer in minibus da 20 posti da Atene in tutta la Grecia."],
["Τηλέφωνο", "Phone", "Telefon", "טלפון", "Телефон", "Telefono"],
["Ωράριο", "Hours", "Erreichbarkeit", "שעות פעילות", "Часы работы", "Orari"],
["Είσοδος οδηγού", "Staff login", "Fahrer-Login", "כניסת נהג", "Вход для водителя", "Accesso autista"],
// ---------- κείμενα που φτιάχνει η σελίδα ----------
["Φωτογραφίες του οχήματος", "Photos of the vehicle", "Fotos des Fahrzeugs", "תמונות של הרכב", "Фото автомобиля", "Foto del veicolo"],
["{t}, φωτογραφία {n}", "{t}, photo {n}", "{t}, Foto {n}", "{t}, תמונה {n}", "{t}, фото {n}", "{t}, foto {n}"],
["Προηγούμενη φωτογραφία", "Previous photo", "Vorheriges Foto", "התמונה הקודמת", "Предыдущее фото", "Foto precedente"],
["Επόμενη φωτογραφία", "Next photo", "Nächstes Foto", "התמונה הבאה", "Следующее фото", "Foto successiva"],
["{h} ώρες εκεί", "{h} hours there", "{h} Std. vor Ort", "{h} שעות במקום", "{h} ч на месте", "{h} ore sul posto"],
["Τιμή για όλο το όχημα", "Price for the whole vehicle", "Preis für das ganze Fahrzeug", "מחיר לכל הרכב", "Цена за весь автомобиль", "Prezzo per l'intero veicolo"],
["Από, για όλο το όχημα", "From, for the whole vehicle", "Ab, für das ganze Fahrzeug", "החל מ־, לכל הרכב", "От, за весь автомобиль", "Da, per l'intero veicolo"],
["Στάση {n}", "Stop {n}", "Stopp {n}", "עצירה {n}", "Остановка {n}", "Fermata {n}"],
["Ενδιάμεση στάση", "Stop on the way", "Zwischenstopp", "עצירה בדרך", "Промежуточная остановка", "Fermata intermedia"],
["Αφαίρεση στάσης {n}", "Remove stop {n}", "Stopp {n} entfernen", "הסרת עצירה {n}", "Удалить остановку {n}", "Rimuovi fermata {n}"],
["Υπολογισμός διαδρομής…", "Calculating route…", "Strecke wird berechnet…", "מחשב מסלול…", "Расчёт маршрута…", "Calcolo del percorso…"],
["Παράδειγμα", "Example", "Beispiel", "דוגמה", "Пример", "Esempio"],
["οδήγηση", "driving", "Fahrzeit", "נסיעה", "в пути", "di guida"],
["Εκδρομή: {t}", "Tour: {t}", "Ausflug: {t}", "טיול: {t}", "Экскурсия: {t}", "Escursione: {t}"],
["Αναχώρηση από {from}, περίπου {h} ώρες στον προορισμό και επιστροφή την ίδια μέρα. Αλλάξτε ώρες ή σημείο παραλαβής αν θέλετε.", "Departure from {from}, about {h} hours at the destination and return the same day. Change the times or pick-up point if you like.", "Abfahrt ab {from}, etwa {h} Stunden am Ziel und Rückfahrt am selben Tag. Ändern Sie Uhrzeiten oder Abholort nach Wunsch.", "יציאה מ־{from}, כ־{h} שעות ביעד וחזרה באותו יום. אפשר לשנות שעות או נקודת איסוף.", "Отправление: {from}, около {h} ч на месте и возвращение в тот же день. Время и место подачи можно изменить.", "Partenza da {from}, circa {h} ore a destinazione e ritorno in giornata. Potete cambiare orari o punto di partenza."],
["Αναχώρηση από {from} και επιστροφή την ίδια μέρα. Αλλάξτε ώρες ή σημείο παραλαβής αν θέλετε.", "Departure from {from} and return the same day. Change the times or pick-up point if you like.", "Abfahrt ab {from} und Rückfahrt am selben Tag. Ändern Sie Uhrzeiten oder Abholort nach Wunsch.", "יציאה מ־{from} וחזרה באותו יום. אפשר לשנות שעות או נקודת איסוף.", "Отправление: {from}, возвращение в тот же день. Время и место подачи можно изменить.", "Partenza da {from} e ritorno in giornata. Potete cambiare orari o punto di partenza."],
["Τελική τιμή", "Final price", "Endpreis", "מחיר סופי", "Итоговая цена", "Prezzo finale"],
["Βάλτε αφετηρία και προορισμό για να δείτε την τιμή.", "Enter a start and destination to see the price.", "Geben Sie Start und Ziel ein, um den Preis zu sehen.", "הזינו מוצא ויעד כדי לראות את המחיר.", "Укажите, откуда и куда, чтобы увидеть цену.", "Inserite partenza e destinazione per vedere il prezzo."],
["Σταθερή τιμή", "Fixed price", "Festpreis", "מחיר קבוע", "Фиксированная цена", "Prezzo fisso"],
["Προκαταβολή {p}%", "Deposit {p}%", "Anzahlung {p} %", "מקדמה {p}%", "Предоплата {p}%", "Acconto {p}%"],
["και {x} στον οδηγό", "and {x} to the driver", "und {x} an den Fahrer", "ועוד {x} לנהג", "и {x} водителю", "e {x} all'autista"],
["Η τιμή είναι για όλο το όχημα, έως {n} επιβάτες.", "The price is for the whole vehicle, up to {n} passengers.", "Der Preis gilt für das ganze Fahrzeug, bis zu {n} Fahrgäste.", "המחיר הוא לכל הרכב, עד {n} נוסעים.", "Цена за весь автомобиль, до {n} пассажиров.", "Il prezzo è per l'intero veicolo, fino a {n} passeggeri."],
["Η απόσταση είναι εκτίμηση.", "The distance is an estimate.", "Die Entfernung ist geschätzt.", "המרחק משוער.", "Расстояние примерное.", "La distanza è stimata."],
["Επιλέξτε αφετηρία από τη λίστα που εμφανίζεται.", "Choose a start point from the list that appears.", "Wählen Sie den Start aus der angezeigten Liste.", "בחרו נקודת מוצא מהרשימה שמופיעה.", "Выберите, откуда, из появившегося списка.", "Scegliete la partenza dall'elenco che compare."],
["Επιλέξτε προορισμό από τη λίστα που εμφανίζεται.", "Choose a destination from the list that appears.", "Wählen Sie das Ziel aus der angezeigten Liste.", "בחרו יעד מהרשימה שמופיעה.", "Выберите, куда, из появившегося списка.", "Scegliete la destinazione dall'elenco che compare."],
["Συμπληρώστε ή αφαιρέστε την κενή στάση.", "Fill in or remove the empty stop.", "Füllen Sie den leeren Zwischenstopp aus oder entfernen Sie ihn.", "מלאו או הסירו את העצירה הריקה.", "Заполните или удалите пустую остановку.", "Compilate o rimuovete la fermata vuota."],
["Μια στιγμή, υπολογίζεται η διαδρομή.", "One moment, the route is being calculated.", "Einen Moment, die Strecke wird berechnet.", "רגע, המסלול מחושב.", "Минуту, маршрут рассчитывается.", "Un attimo, stiamo calcolando il percorso."],
["Βάλτε ημερομηνία και ώρα παραλαβής.", "Enter the pick-up date and time.", "Geben Sie Datum und Uhrzeit der Abholung ein.", "הזינו תאריך ושעת איסוף.", "Укажите дату и время подачи.", "Inserite data e ora di partenza."],
["Οι online κρατήσεις γίνονται τουλάχιστον {h} ώρες πριν. Για κάτι πιο άμεσο καλέστε στο {phone}.", "Online bookings must be made at least {h} hours ahead. For anything sooner, call {phone}.", "Online-Buchungen sind mindestens {h} Stunden im Voraus möglich. Für kurzfristige Fahrten rufen Sie {phone} an.", "הזמנות אונליין מתבצעות לפחות {h} שעות מראש. לנסיעה דחופה יותר התקשרו ל־{phone}.", "Онлайн-бронирование возможно не позднее чем за {h} ч. Если нужно срочно, звоните {phone}.", "Le prenotazioni online vanno fatte almeno {h} ore prima. Per qualcosa di più urgente chiamate il {phone}."],
["Το όχημα έχει {n} θέσεις επιβατών. Για μεγαλύτερη ομάδα καλέστε μας.", "The vehicle has {n} passenger seats. For a larger group, call us.", "Das Fahrzeug hat {n} Sitzplätze. Für größere Gruppen rufen Sie uns an.", "ברכב יש {n} מקומות לנוסעים. לקבוצה גדולה יותר התקשרו אלינו.", "В автомобиле {n} пассажирских мест. Для группы больше звоните нам.", "Il veicolo ha {n} posti passeggeri. Per gruppi più numerosi chiamateci."],
["Χωράνε έως {n} μεγάλες βαλίτσες. Γράψτε μας στις σημειώσεις για ειδικές αποσκευές.", "Up to {n} large suitcases fit. Tell us about special luggage in the notes.", "Es passen bis zu {n} große Koffer. Sondergepäck bitte in den Hinweisen angeben.", "נכנסות עד {n} מזוודות גדולות. ספרו לנו בהערות על כבודה מיוחדת.", "Помещается до {n} больших чемоданов. Об особом багаже напишите в заметках.", "Entrano fino a {n} valigie grandi. Per bagagli speciali scriveteci nelle note."],
["Βάλτε ημερομηνία και ώρα επιστροφής.", "Enter the return date and time.", "Geben Sie Datum und Uhrzeit der Rückfahrt ein.", "הזינו תאריך ושעת חזרה.", "Укажите дату и время обратной поездки.", "Inserite data e ora del ritorno."],
["Η επιστροφή πρέπει να είναι μετά την άφιξη στον προορισμό.", "The return must be after you arrive at the destination.", "Die Rückfahrt muss nach der Ankunft am Ziel liegen.", "החזרה צריכה להיות אחרי ההגעה ליעד.", "Обратная поездка должна быть после прибытия.", "Il ritorno deve essere dopo l'arrivo a destinazione."],
["Γράψτε το ονοματεπώνυμό σας.", "Enter your full name.", "Geben Sie Ihren vollständigen Namen ein.", "כתבו את שמכם המלא.", "Укажите имя и фамилию.", "Scrivete nome e cognome."],
["Γράψτε ένα κινητό με 10 ψηφία, για να σας βρει ο οδηγός.", "Enter a mobile number with country code, so the driver can reach you.", "Geben Sie eine Handynummer mit Ländervorwahl ein, damit der Fahrer Sie erreicht.", "כתבו מספר נייד עם קידומת מדינה, כדי שהנהג יוכל להשיג אתכם.", "Укажите мобильный номер с кодом страны, чтобы водитель мог с вами связаться.", "Scrivete un cellulare con prefisso internazionale, così l'autista può contattarvi."],
["Το email δεν φαίνεται σωστό.", "The email doesn't look right.", "Die E-Mail-Adresse scheint nicht korrekt.", "כתובת האימייל לא נראית תקינה.", "Email указан неверно.", "L'email non sembra corretta."],
["Χρειάζεται να συμφωνήσετε με τους όρους προκαταβολής.", "You need to accept the deposit terms.", "Bitte stimmen Sie den Anzahlungsbedingungen zu.", "יש לאשר את תנאי המקדמה.", "Нужно согласиться с условиями предоплаты.", "Dovete accettare le condizioni dell'acconto."],
["Καταχώρηση…", "Saving…", "Wird gespeichert…", "שומר…", "Сохраняем…", "Salvataggio…"],
["Η κράτηση δεν καταχωρήθηκε: {e} Δοκιμάστε ξανά ή καλέστε στο {phone}.", "The booking was not saved: {e} Try again or call {phone}.", "Die Buchung wurde nicht gespeichert: {e} Versuchen Sie es erneut oder rufen Sie {phone} an.", "ההזמנה לא נשמרה: {e} נסו שוב או התקשרו ל־{phone}.", "Бронирование не сохранено: {e} Попробуйте ещё раз или позвоните {phone}.", "La prenotazione non è stata registrata: {e} Riprovate o chiamate il {phone}."],
["Δικαιούχος", "Account holder", "Kontoinhaber", "שם המוטב", "Получатель", "Intestatario"],
["Τράπεζα", "Bank", "Bank", "בנק", "Банк", "Banca"],
["Αιτιολογία", "Payment reference", "Verwendungszweck", "תיאור ההעברה", "Назначение платежа", "Causale"],
["Λογαριασμός {n}", "Account {n}", "Konto {n}", "חשבון {n}", "Счёт {n}", "Conto {n}"],
["Καταθέστε σε όποια από τις τράπεζες σας βολεύει.", "Pay into whichever of these banks suits you.", "Überweisen Sie auf das Konto, das Ihnen am besten passt.", "אפשר להעביר לכל אחד מהבנקים, לפי מה שנוח לכם.", "Переведите в любой из этих банков, как вам удобнее.", "Versate su una qualsiasi di queste banche, come preferite."],
["συμπληρώνεται από την εφαρμογή", "provided soon", "folgt in Kürze", "יימסר בקרוב", "будет указано", "in arrivo"],
["Ανεβάστε φωτογραφία ή PDF.", "Upload a photo or PDF.", "Laden Sie ein Foto oder PDF hoch.", "העלו תמונה או PDF.", "Загрузите фото или PDF.", "Caricate una foto o un PDF."],
["Το αρχείο ξεπερνά τα 10 MB.", "The file is larger than 10 MB.", "Die Datei ist größer als 10 MB.", "הקובץ גדול מ־10MB.", "Файл больше 10 МБ.", "Il file supera i 10 MB."],
["Προεπισκόπηση καταθετηρίου", "Receipt preview", "Belegvorschau", "תצוגה מקדימה של האישור", "Просмотр квитанции", "Anteprima della ricevuta"],
["Η κράτηση έχει ακυρωθεί. Για οτιδήποτε καλέστε μας.", "The booking has been cancelled. Call us for anything you need.", "Die Buchung wurde storniert. Rufen Sie uns bei Fragen an.", "ההזמנה בוטלה. לכל שאלה התקשרו אלינו.", "Бронирование отменено. По любым вопросам звоните нам.", "La prenotazione è stata annullata. Per qualsiasi cosa chiamateci."],
["Η κράτηση καταχωρήθηκε", "Booking received", "Buchung eingegangen", "ההזמנה התקבלה", "Бронирование принято", "Prenotazione registrata"],
["Ο οδηγός ειδοποιήθηκε", "The driver has been notified", "Der Fahrer wurde benachrichtigt", "הנהג קיבל התראה", "Водитель уведомлён", "L'autista è stato avvisato"],
["Το καταθετήριο στάλθηκε", "Receipt sent", "Beleg gesendet", "האישור נשלח", "Квитанция отправлена", "Ricevuta inviata"],
["Ελέγχεται η κατάθεση", "The payment is being checked", "Die Zahlung wird geprüft", "ההעברה בבדיקה", "Оплата проверяется", "Il pagamento è in verifica"],
["Αναμένεται το καταθετήριο", "Waiting for the receipt", "Beleg ausstehend", "ממתינים לאישור ההעברה", "Ожидается квитанция", "In attesa della ricevuta"],
["Ανεβάστε το από εδώ μόλις κάνετε την κατάθεση", "Upload it here once you've made the transfer", "Laden Sie ihn hier hoch, sobald Sie überwiesen haben", "העלו אותו מכאן ברגע שתבצעו את ההעברה", "Загрузите её здесь после перевода", "Caricatela qui appena fatto il bonifico"],
["Θα σας ενημερώσει στο κινητό", "You'll be told on your mobile", "Sie erhalten eine Nachricht aufs Handy", "תקבלו עדכון לנייד", "Сообщим на мобильный", "Vi avviserà sul cellulare"],
["Καλό ταξίδι", "Have a good trip", "Gute Fahrt", "נסיעה טובה", "Счастливого пути", "Buon viaggio"],
["Ο οδηγός σας περιμένει στο σημείο παραλαβής", "The driver waits for you at the pick-up point", "Der Fahrer erwartet Sie am Abholort", "הנהג מחכה לכם בנקודת האיסוף", "Водитель ждёт вас в месте подачи", "L'autista vi aspetta al punto di partenza"],
["Κωδικός", "Code", "Code", "קוד", "Код", "Codice"],
["Κρατήστε τον κωδικό. Την πορεία της κράτησης τη βλέπετε στην ενότητα «Η κράτησή μου» με τον κωδικό και το κινητό σας.", "Keep the code. You can follow your booking under “My booking” with the code and your mobile number.", "Bewahren Sie den Code auf. Den Stand Ihrer Buchung sehen Sie unter „Meine Buchung“ mit Code und Handynummer.", "שמרו את הקוד. את מצב ההזמנה אפשר לראות ב„ההזמנה שלי” עם הקוד ומספר הנייד.", "Сохраните код. Статус бронирования можно посмотреть в разделе «Мой заказ» по коду и номеру телефона.", "Conservate il codice. Potete seguire la prenotazione in «La mia prenotazione» con il codice e il cellulare."],
["Νέα κράτηση", "New booking", "Neue Buchung", "הזמנה חדשה", "Новое бронирование", "Nuova prenotazione"],
["Βάλτε κωδικό κράτησης και το κινητό που δώσατε.", "Enter the booking code and the mobile number you gave.", "Geben Sie den Buchungscode und Ihre Handynummer ein.", "הזינו קוד הזמנה ואת מספר הנייד שמסרתם.", "Укажите код бронирования и номер телефона.", "Inserite il codice di prenotazione e il cellulare indicato."],
["Αναζήτηση…", "Searching…", "Suche…", "מחפש…", "Поиск…", "Ricerca…"],
["Δεν βρέθηκε κράτηση με αυτόν τον κωδικό και κινητό.", "No booking found with this code and mobile number.", "Keine Buchung mit diesem Code und dieser Handynummer gefunden.", "לא נמצאה הזמנה עם הקוד והנייד האלה.", "Бронирование с таким кодом и номером не найдено.", "Nessuna prenotazione trovata con questo codice e cellulare."],
["{when} · σύνολο {t} · προκαταβολή {d}", "{when} · total {t} · deposit {d}", "{when} · gesamt {t} · Anzahlung {d}", "{when} · סה״כ {t} · מקדמה {d}", "{when} · всего {t} · предоплата {d}", "{when} · totale {t} · acconto {d}"],
["Φωτογραφία ή PDF", "Photo or PDF", "Foto oder PDF", "תמונה או PDF", "Фото или PDF", "Foto o PDF"],
["Αποστολή", "Send", "Senden", "שליחה", "Отправить", "Invia"],
["Αποστολή…", "Sending…", "Wird gesendet…", "שולח…", "Отправка…", "Invio…"],
["Το καταθετήριο στάλθηκε. Ο οδηγός ειδοποιήθηκε.", "Receipt sent. The driver has been notified.", "Beleg gesendet. Der Fahrer wurde benachrichtigt.", "האישור נשלח. הנהג קיבל התראה.", "Квитанция отправлена. Водитель уведомлён.", "Ricevuta inviata. L'autista è stato avvisato."],
["Αεροδρόμιο", "Airport", "Flughafen", "שדה התעופה", "Аэропорт", "Aeroporto"],
["σταθερή τιμή", "fixed price", "Festpreis", "מחיר קבוע", "фиксированная цена", "prezzo fisso"],
["περίπου {km} km", "about {km} km", "ca. {km} km", "כ־{km} ק״מ", "около {km} км", "circa {km} km"],
["Βασική χρέωση + ανά km", "Base fare + per km", "Grundpreis + pro km", "תעריף בסיס + לק״מ", "Посадка + за км", "Tariffa base + al km"],
["Ελάχιστη χρέωση", "Minimum fare", "Mindestpreis", "מחיר מינימום", "Минимальная стоимость", "Tariffa minima"],
["Νυχτερινή ώρα {a}:00–{b}:00", "Night hours {a}:00–{b}:00", "Nachtzeit {a}:00–{b}:00", "שעות לילה {a}:00–{b}:00", "Ночное время {a}:00–{b}:00", "Fascia notturna {a}:00–{b}:00"],
["Επιστροφή με το ίδιο όχημα", "Return with the same vehicle", "Rückfahrt mit demselben Fahrzeug", "חזרה באותו רכב", "Обратно на том же автомобиле", "Ritorno con lo stesso veicolo"],
["Αναμονή, ίδια μέρα", "Waiting, same day", "Wartezeit, am selben Tag", "המתנה, באותו יום", "Ожидание в тот же день", "Attesa, in giornata"],
["{x}/ώρα", "{x}/hour", "{x}/Std.", "{x} לשעה", "{x}/час", "{x}/ora"],
["Εκτός {base}: άδεια χλμ οχήματος", "Outside {base}: empty vehicle km", "Außerhalb von {base}: Leerkilometer", "מחוץ ל{base}: ק״מ ריקים של הרכב", "Холостой пробег вне зоны «{base}»", "Fuori {base}: km a vuoto del veicolo"],
["Προκαταβολή για κράτηση", "Deposit to book", "Anzahlung bei Buchung", "מקדמה להזמנה", "Предоплата при бронировании", "Acconto alla prenotazione"],
["Επιλέξτε αφετηρία από τη λίστα.", "Choose a start point from the list.", "Wählen Sie den Start aus der Liste.", "בחרו נקודת מוצא מהרשימה.", "Выберите, откуда, из списка.", "Scegliete la partenza dall'elenco."],
["Επιλέξτε προορισμό από τη λίστα.", "Choose a destination from the list.", "Wählen Sie das Ziel aus der Liste.", "בחרו יעד מהרשימה.", "Выберите, куда, из списка.", "Scegliete la destinazione dall'elenco."],
["Η σύνδεση με το σύστημα κρατήσεων απέτυχε.", "Could not connect to the booking system.", "Verbindung zum Buchungssystem fehlgeschlagen.", "החיבור למערכת ההזמנות נכשל.", "Не удалось подключиться к системе бронирования.", "Connessione al sistema di prenotazione non riuscita."],
// ---------- υπολογισμός τιμής, χάρτης, βοηθητικά ----------
["{h} ώ {m}′", "{h} h {m}′", "{h} Std. {m}′", "{h} ש׳ {m}′", "{h} ч {m}′", "{h} h {m}′"],
["Αναμένεται προκαταβολή", "Awaiting deposit", "Anzahlung ausstehend", "ממתין למקדמה", "Ожидается предоплата", "In attesa di acconto"],
["Καταθετήριο προς έλεγχο", "Receipt being checked", "Beleg wird geprüft", "אישור בבדיקה", "Квитанция на проверке", "Ricevuta in verifica"],
["Επιβεβαιωμένη", "Confirmed", "Bestätigt", "מאושרת", "Подтверждено", "Confermata"],
["Ολοκληρώθηκε", "Completed", "Abgeschlossen", "הושלמה", "Завершено", "Completata"],
["Ακυρώθηκε", "Cancelled", "Storniert", "בוטלה", "Отменено", "Annullata"],
["Σταθερή τιμή εκδρομής, με αναμονή και επιστροφή", "Fixed tour price, including waiting and return", "Festpreis für den Ausflug, inkl. Wartezeit und Rückfahrt", "מחיר קבוע לטיול, כולל המתנה וחזרה", "Фиксированная цена экскурсии с ожиданием и обратной дорогой", "Prezzo fisso dell'escursione, con attesa e ritorno"],
["Παιδικά καθίσματα × {n}", "Child seats × {n}", "Kindersitze × {n}", "מושבי ילדים × {n}", "Детские кресла × {n}", "Seggiolini × {n}"],
["Διαδρομή {km} km", "Route {km} km", "Strecke {km} km", "מסלול {km} ק״מ", "Маршрут {km} км", "Percorso {km} km"],
["{a} βάση + {b}/km", "{a} base + {b}/km", "{a} Grundpreis + {b}/km", "{a} בסיס + {b} לק״מ", "{a} посадка + {b}/км", "{a} base + {b}/km"],
["Καμία διαδρομή κάτω από {x}", "No ride costs less than {x}", "Keine Fahrt unter {x}", "אין נסיעה מתחת ל־{x}", "Ни одна поездка не дешевле {x}", "Nessuna corsa sotto {x}"],
["Νυχτερινή ώρα +{p}%", "Night hours +{p}%", "Nachtzuschlag +{p} %", "שעות לילה +{p}%", "Ночное время +{p}%", "Fascia notturna +{p}%"],
["Αναμονή {h} ώρες", "Waiting {h} hours", "Wartezeit {h} Std.", "המתנה {h} שעות", "Ожидание {h} ч", "Attesa {h} ore"],
["{x}/ώρα, η πρώτη ώρα δωρεάν", "{x}/hour, first hour free", "{x}/Std., erste Stunde gratis", "{x} לשעה, השעה הראשונה חינם", "{x}/час, первый час бесплатно", "{x}/ora, la prima ora gratis"],
["{x}/ώρα, οι πρώτες {n} ώρες δωρεάν", "{x}/hour, first {n} hours free", "{x}/Std., die ersten {n} Stunden gratis", "{x} לשעה, {n} השעות הראשונות חינם", "{x}/час, первые {n} ч бесплатно", "{x}/ora, le prime {n} ore gratis"],
["Μετακίνηση οχήματος {km} km", "Vehicle positioning {km} km", "Anfahrt des Fahrzeugs {km} km", "הגעת הרכב {km} ק״מ", "Подача автомобиля {km} км", "Trasferimento del veicolo {km} km"],
["Τα χιλιόμετρα που κάνει άδειο το όχημα από και προς {base}, {x}/km", "Kilometres the vehicle drives empty to and from {base}, {x}/km", "Kilometer, die das Fahrzeug leer von und nach {base} fährt, {x}/km", "הקילומטרים שהרכב נוסע ריק מ{base} ובחזרה, {x} לק״מ", "Холостой пробег автомобиля (база: {base}), {x}/км", "Chilometri che il veicolo percorre a vuoto da e per {base}, {x}/km"],
["Διαδρομή επιστροφής", "Return trip", "Rückfahrt", "נסיעה חזרה", "Обратная поездка", "Viaggio di ritorno"],
["Περιλαμβάνει νυχτερινή +{p}%", "Includes night rate +{p}%", "Inkl. Nachtzuschlag +{p} %", "כולל תוספת לילה +{p}%", "Включая ночной тариф +{p}%", "Include notturno +{p}%"],
["Ίδια διαδρομή αντίστροφα", "Same route in reverse", "Gleiche Strecke zurück", "אותו מסלול בכיוון ההפוך", "Тот же маршрут в обратную сторону", "Stesso percorso al contrario"],
["Έκπτωση επιστροφής −{p}%", "Return discount −{p}%", "Rückfahrtrabatt −{p} %", "הנחת חזרה −{p}%", "Скидка на обратный путь −{p}%", "Sconto ritorno −{p}%"],
["Χάρτης διαδρομής", "Route map", "Streckenkarte", "מפת המסלול", "Карта маршрута", "Mappa del percorso"],
["Αντιγράφηκε", "Copied", "Kopiert", "הועתק", "Скопировано", "Copiato"],
["Η αντιγραφή δεν επιτράπηκε. Επιλέξτε το κείμενο και αντιγράψτε το.", "Copying was blocked. Select the text and copy it.", "Kopieren nicht erlaubt. Markieren und kopieren Sie den Text.", "ההעתקה נחסמה. סמנו את הטקסט והעתיקו אותו.", "Копирование запрещено. Выделите текст и скопируйте его.", "Copia non consentita. Selezionate il testo e copiatelo."],
["Δεν βρέθηκε η τοποθεσία. Δοκιμάστε ξανά.", "Location not found. Try again.", "Ort nicht gefunden. Bitte erneut versuchen.", "המיקום לא נמצא. נסו שוב.", "Место не найдено. Попробуйте ещё раз.", "Luogo non trovato. Riprovate."],
["Γλώσσα", "Language", "Sprache", "שפה", "Язык", "Lingua"],
// ---------- αρχικό περιεχόμενο site (μεταφράζεται όσο οι ιδιοκτήτες δεν το αλλάζουν) ----------
["Από πόρτα σε πόρτα, σε Αθήνα και όλη την Ελλάδα.", "Door to door, in Athens and all over Greece.", "Von Tür zu Tür, in Athen und ganz Griechenland.", "מדלת לדלת, באתונה ובכל יוון.", "От двери до двери, в Афинах и по всей Греции.", "Porta a porta, ad Atene e in tutta la Grecia."],
["Αεροδρόμιο, λιμάνι, εκδρομές και ταξίδια με minibus 20 θέσεων. Γράψτε τη διαδρομή, δείτε την τελική τιμή αμέσως και κλείστε με μικρή προκαταβολή.", "Airport, port, day trips and journeys by 20-seat minibus. Enter your route, see the final price instantly and book with a small deposit.", "Flughafen, Hafen, Ausflüge und Reisen im Kleinbus mit 20 Sitzen. Strecke eingeben, Endpreis sofort sehen und mit kleiner Anzahlung buchen.", "שדה תעופה, נמל, טיולים ונסיעות במיניבוס בן 20 מקומות. הזינו מסלול, ראו מיד את המחיר הסופי והזמינו עם מקדמה קטנה.", "Аэропорт, порт, экскурсии и поездки на микроавтобусе на 20 мест. Укажите маршрут, сразу увидите итоговую цену и бронируйте с небольшой предоплатой.", "Aeroporto, porto, escursioni e viaggi in minibus da 20 posti. Inserite il percorso, vedete subito il prezzo finale e prenotate con un piccolo acconto."],
["Minibus 20 θέσεων", "20-seat minibus", "Kleinbus mit 20 Sitzen", "מיניבוס 20 מקומות", "Микроавтобус на 20 мест", "Minibus da 20 posti"],
["Ένα όχημα, ένας οδηγός που το προσέχει. Χωράει όλη η παρέα με τις βαλίτσες της, χωρίς δεύτερο ταξί.", "One vehicle, one driver who looks after it. The whole group fits with its luggage, no second taxi needed.", "Ein Fahrzeug, ein Fahrer, der es pflegt. Die ganze Gruppe passt samt Gepäck hinein, ohne zweites Taxi.", "רכב אחד, נהג אחד שדואג לו. כל החבורה נכנסת עם המזוודות, בלי מונית נוספת.", "Один автомобиль и водитель, который за ним следит. Вся компания поместится с багажом, без второго такси.", "Un veicolo, un autista che se ne prende cura. Ci sta tutto il gruppo con i bagagli, senza un secondo taxi."],
["20 άνετες δερμάτινες θέσεις με ζώνες", "20 comfortable leather seats with seat belts", "20 bequeme Ledersitze mit Gurten", "20 מושבי עור נוחים עם חגורות", "20 удобных кожаных кресел с ремнями", "20 comodi sedili in pelle con cinture"],
["Μεγάλος χώρος αποσκευών για όλη την ομάδα", "Large luggage space for the whole group", "Großer Gepäckraum für die ganze Gruppe", "תא מטען גדול לכל הקבוצה", "Большой багажный отсек для всей группы", "Ampio vano bagagli per tutto il gruppo"],
["Κλιματισμός σε όλες τις σειρές", "Air conditioning in every row", "Klimaanlage in allen Reihen", "מיזוג אוויר בכל השורות", "Кондиционер во всех рядах", "Aria condizionata in tutte le file"],
["Φορτιστές USB για κινητά", "USB phone chargers", "USB-Ladeanschlüsse fürs Handy", "מטעני USB לטלפונים", "USB-зарядки для телефонов", "Prese USB per i telefoni"],
["Παιδικά καθίσματα κατόπιν αιτήματος", "Child seats on request", "Kindersitze auf Anfrage", "מושבי ילדים לפי בקשה", "Детские кресла по запросу", "Seggiolini su richiesta"],
["Υποδοχή με πινακίδα σε αεροδρόμιο και λιμάνι", "Meet & greet with a name sign at the airport and port", "Empfang mit Namensschild an Flughafen und Hafen", "קבלת פנים עם שלט בשדה התעופה ובנמל", "Встреча с табличкой в аэропорту и порту", "Accoglienza con cartello in aeroporto e al porto"],
["Κάθε μέρα, όλο το 24ωρο", "Every day, 24 hours", "Täglich, rund um die Uhr", "כל יום, 24 שעות", "Ежедневно, круглосуточно", "Tutti i giorni, 24 ore su 24"],
["Η τιμή είναι για όλο το όχημα, έως 20 επιβάτες, και περιλαμβάνει καύσιμα, διόδια και ΦΠΑ.", "The price is for the whole vehicle, up to 20 passengers, and includes fuel, tolls and VAT.", "Der Preis gilt für das ganze Fahrzeug, bis zu 20 Fahrgäste, inkl. Kraftstoff, Maut und MwSt.", "המחיר הוא לכל הרכב, עד 20 נוסעים, וכולל דלק, כבישי אגרה ומע״מ.", "Цена за весь автомобиль, до 20 пассажиров, включая топливо, платные дороги и НДС.", "Il prezzo è per l'intero veicolo, fino a 20 passeggeri, e include carburante, pedaggi e IVA."],
["Δελφοί και Αράχωβα", "Delphi and Arachova", "Delphi und Arachova", "דלפי וארחובה", "Дельфы и Арахова", "Delfi e Arachova"],
["Ο ομφαλός της γης, το μουσείο και καφές στην Αράχωβα στην επιστροφή.", "The navel of the world, the museum and coffee in Arachova on the way back.", "Der Nabel der Welt, das Museum und Kaffee in Arachova auf dem Rückweg.", "טבור העולם, המוזיאון וקפה בארחובה בדרך חזרה.", "Пуп земли, музей и кофе в Арахове на обратном пути.", "L'ombelico del mondo, il museo e un caffè ad Arachova al ritorno."],
["Ηλιοβασίλεμα στο Σούνιο", "Sunset at Sounion", "Sonnenuntergang am Kap Sounion", "שקיעה בסוניון", "Закат на мысе Сунион", "Tramonto a Capo Sounion"],
["Ο ναός του Ποσειδώνα πάνω από το Αιγαίο, με διαδρομή από την παραλιακή.", "The Temple of Poseidon above the Aegean, via the coastal road.", "Der Poseidontempel über der Ägäis, auf der Küstenstraße.", "מקדש פוסידון מעל הים האגאי, בדרך החוף.", "Храм Посейдона над Эгейским морем, по прибрежной дороге.", "Il Tempio di Poseidone sopra l'Egeo, lungo la strada costiera."],
["Μυκήνες, Επίδαυρος, Ναύπλιο", "Mycenae, Epidaurus, Nafplio", "Mykene, Epidauros, Nafplio", "מיקנה, אפידאורוס, נאפליו", "Микены, Эпидавр, Нафплион", "Micene, Epidauro, Nauplia"],
["Ολοήμερη εκδρομή στην Αργολίδα με στάση στον Ισθμό της Κορίνθου.", "Full-day trip to the Argolis with a stop at the Corinth Canal.", "Tagesausflug in die Argolis mit Halt am Kanal von Korinth.", "טיול יום שלם בארגוליס עם עצירה בתעלת קורינתוס.", "Экскурсия на целый день в Арголиду с остановкой у Коринфского канала.", "Escursione di un giorno in Argolide con sosta al Canale di Corinto."],
["Δελφοί, Φωκίδα", "Delphi, Phocis", "Delphi, Phokis", "דלפי", "Дельфы", "Delfi, Focide"],
["Ναός Ποσειδώνα, Σούνιο", "Temple of Poseidon, Sounion", "Poseidontempel, Sounion", "מקדש פוסידון, סוניון", "Храм Посейдона, Сунион", "Tempio di Poseidone, Sounion"],
["Ναύπλιο, Αργολίδα", "Nafplio, Argolis", "Nafplio, Argolis", "נאפליו", "Нафплион, Арголида", "Nauplia, Argolide"],
["Αεροδρόμιο Αθηνών", "Athens Airport", "Flughafen Athen", "שדה התעופה של אתונה", "Аэропорт Афин", "Aeroporto di Atene"],
["Κέντρο Αθήνας", "Athens centre", "Athen Zentrum", "מרכז אתונה", "Центр Афин", "Centro di Atene"],
["Λιμάνι Πειραιά", "Port of Piraeus", "Hafen Piräus", "נמל פיראוס", "Порт Пирей", "Porto del Pireo"],
["Λιμάνι Ραφήνας", "Port of Rafina", "Hafen Rafina", "נמל רפינה", "Порт Рафина", "Porto di Rafina"],
["Νότια προάστια", "Southern suburbs", "Südliche Vororte", "הפרברים הדרומיים", "Южные пригороды", "Periferia sud"],
["Βόρεια προάστια", "Northern suburbs", "Nördliche Vororte", "הפרברים הצפוניים", "Северные пригороды", "Periferia nord"],
["Αθήνα", "Athens", "Athen", "אתונה", "Афины", "Atene"],
// ---------- γνωστά μέρη με τοπικό όνομα ----------
["Αεροδρόμιο Αθηνών «Ελ. Βενιζέλος»", "Athens Airport “El. Venizelos”", "Flughafen Athen „El. Venizelos“", "שדה התעופה של אתונה", "Аэропорт Афин «Элефтериос Венизелос»", "Aeroporto di Atene «El. Venizelos»"],
["Σύνταγμα, κέντρο Αθήνας", "Syntagma, Athens centre", "Syntagma, Athen Zentrum", "כיכר סינטגמה, מרכז אתונה", "Синтагма, центр Афин", "Syntagma, centro di Atene"],
["Ακρόπολη", "Acropolis", "Akropolis", "האקרופוליס", "Акрополь", "Acropoli"],
["Πειραιάς", "Piraeus", "Piräus", "פיראוס", "Пирей", "Pireo"],
["Αττική", "Attica", "Attika", "אטיקה", "Аттика", "Attica"],
["Θεσσαλονίκη", "Thessaloniki", "Thessaloniki", "סלוניקי", "Салоники", "Salonicco"],
["Δελφοί", "Delphi", "Delphi", "דלפי", "Дельфы", "Delfi"],
["Μετέωρα, Καλαμπάκα", "Meteora, Kalambaka", "Meteora, Kalambaka", "מטאורה, קלמבקה", "Метеоры, Каламбака", "Meteore, Kalambaka"],
["Ναύπλιο", "Nafplio", "Nafplio", "נאפליו", "Нафплион", "Nauplia"],
["Μυκήνες", "Mycenae", "Mykene", "מיקנה", "Микены", "Micene"],
["Αρχαία Ολυμπία", "Ancient Olympia", "Antikes Olympia", "אולימפיה העתיקה", "Древняя Олимпия", "Antica Olimpia"],
["Αρχαίο θέατρο Επιδαύρου", "Ancient Theatre of Epidaurus", "Antikes Theater von Epidauros", "התיאטרון העתיק של אפידאורוס", "Театр Эпидавра", "Teatro antico di Epidauro"],
["Κόρινθος", "Corinth", "Korinth", "קורינתוס", "Коринф", "Corinto"],
["Πάτρα", "Patras", "Patras", "פטרס", "Патры", "Patrasso"],
["Σπάρτη", "Sparta", "Sparta", "ספרטה", "Спарта", "Sparta"],
["Θήβα", "Thebes", "Theben", "תבאי", "Фивы", "Tebe"],
["Μαραθώνας", "Marathon", "Marathon", "מרתון", "Марафон", "Maratona"]
];

/* Λατινικά ονόματα για όλα τα μέρη (όταν δεν υπάρχει τοπική μετάφραση πιο πάνω) */
const PL = { "ath-air": "Athens Airport “El. Venizelos”", "ath-center": "Syntagma, Athens centre", piraeus: "Port of Piraeus", rafina: "Port of Rafina", lavrio: "Port of Lavrio", acropolis: "Acropolis", glyfada: "Glyfada", vouliagmeni: "Vouliagmeni", kifisia: "Kifisia", marousi: "Marousi", sounio: "Temple of Poseidon, Sounion", marathonas: "Marathon", "porto-rafti": "Porto Rafti", "nea-makri": "Nea Makri", elefsina: "Elefsina", megara: "Megara", oropos: "Oropos", loutraki: "Loutraki", korinthos: "Corinth", xylokastro: "Xylokastro", nafplio: "Nafplio", epidavros: "Ancient Theatre of Epidaurus", mykines: "Mycenae", argos: "Argos", "porto-heli": "Porto Cheli", ermioni: "Ermioni", tripoli: "Tripoli", leonidio: "Leonidio", megalopoli: "Megalopoli", sparti: "Sparta", monemvasia: "Monemvasia", gytheio: "Gythio", kalamata: "Kalamata", pylos: "Pylos", kyparissia: "Kyparissia", olympia: "Ancient Olympia", pyrgos: "Pyrgos", amaliada: "Amaliada", kyllini: "Port of Kyllini", patra: "Patras", "patra-port": "Port of Patras", aigio: "Aigio", kalavryta: "Kalavryta", nafpaktos: "Nafpaktos", mesologgi: "Missolonghi", agrinio: "Agrinio", delphi: "Delphi", arachova: "Arachova", galaxidi: "Galaxidi", amfissa: "Amfissa", livadeia: "Livadeia", thiva: "Thebes", chalkida: "Chalkida", eretria: "Eretria", kymi: "Kymi", istiaia: "Istiaia", karpenisi: "Karpenisi", lamia: "Lamia", "kamena-vourla": "Kamena Vourla", volos: "Volos", almyros: "Almyros", larisa: "Larissa", farsala: "Farsala", karditsa: "Karditsa", trikala: "Trikala", kalampaka: "Meteora, Kalambaka", ioannina: "Ioannina", metsovo: "Metsovo", igoumenitsa: "Port of Igoumenitsa", parga: "Parga", preveza: "Preveza", arta: "Arta", katerini: "Katerini", litochoro: "Litochoro, Mount Olympus", thess: "Thessaloniki", skg: "Thessaloniki Airport “Makedonia”", moudania: "Nea Moudania, Halkidiki", polygyros: "Polygyros", veroia: "Veria", naousa: "Naousa", edessa: "Edessa", giannitsa: "Giannitsa", kilkis: "Kilkis", kozani: "Kozani", ptolemaida: "Ptolemaida", grevena: "Grevena", kastoria: "Kastoria", florina: "Florina", serres: "Serres", drama: "Drama", kavala: "Kavala", xanthi: "Xanthi", komotini: "Komotini", alexandroupoli: "Alexandroupoli" };
const SUB = { "Σπάτα, Αττική": "Spata, Attica", "Ραφήνα, Αττική": "Rafina, Attica", "Λαύριο, Αττική": "Lavrio, Attica", "Κορινθία": "Corinthia", "Αργολίδα": "Argolis", "Αρκαδία": "Arcadia", "Λακωνία": "Laconia", "Μεσσηνία": "Messinia", "Ηλεία": "Ilia", "Αχαΐα": "Achaea", "Αιτωλοακαρνανία": "Aetolia-Acarnania", "Φωκίδα": "Phocis", "Βοιωτία": "Boeotia", "Εύβοια": "Evia", "Ευρυτανία": "Evrytania", "Φθιώτιδα": "Phthiotis", "Μαγνησία": "Magnesia", "Θεσσαλία": "Thessaly", "Λάρισα": "Larissa", "Τρίκαλα": "Trikala", "Ήπειρος": "Epirus", "Θεσπρωτία": "Thesprotia", "Πρέβεζα": "Preveza", "Πιερία": "Pieria", "Μακεδονία": "Macedonia", "Χαλκιδική": "Halkidiki", "Ημαθία": "Imathia", "Πέλλα": "Pella", "Κοζάνη": "Kozani", "Δυτική Μακεδονία": "Western Macedonia", "Θράκη": "Thrace" };

const FLAGS = {
  el: '<symbol id="fl-el" viewBox="0 0 27 18" preserveAspectRatio="none"><rect width="27" height="18" fill="#0d5eaf"/><path d="M0 3h27M0 7h27M0 11h27M0 15h27" stroke="#fff" stroke-width="2"/><rect width="10" height="10" fill="#0d5eaf"/><path d="M5 0v10M0 5h10" stroke="#fff" stroke-width="2"/></symbol>',
  en: '<symbol id="fl-en" viewBox="0 0 60 30" preserveAspectRatio="none"><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></symbol>',
  de: '<symbol id="fl-de" viewBox="0 0 5 3" preserveAspectRatio="none"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></symbol>',
  he: '<symbol id="fl-he" viewBox="0 0 220 160" preserveAspectRatio="none"><rect width="220" height="160" fill="#fff"/><rect y="15" width="220" height="25" fill="#0038b8"/><rect y="120" width="220" height="25" fill="#0038b8"/><path d="M110 47l28.6 49.5H81.4zM110 113L81.4 63.5h57.2z" fill="none" stroke="#0038b8" stroke-width="5.5"/></symbol>',
  ru: '<symbol id="fl-ru" viewBox="0 0 9 6" preserveAspectRatio="none"><rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039a6"/><rect y="4" width="9" height="2" fill="#d52b1e"/></symbol>',
  it: '<symbol id="fl-it" viewBox="0 0 3 2" preserveAspectRatio="none"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></symbol>'
};

/* ---------- μηχανή ---------- */
const norm = s => String(s ?? "").replace(/\s+/g, " ").trim();
const M = {};
CODES.slice(1).forEach((c, i) => { M[c] = new Map(D.map(r => [norm(r[0]), r[i + 1]])); });
const fill = (s, v) => (v ? String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] ?? m)) : String(s));

const pick = () => {
  try { const u = new URLSearchParams(location.search).get("lang"); if (CODES.includes(u)) { try { localStorage.setItem("sg_lang", u); } catch {} return u; } } catch {}
  try { const s = localStorage.getItem("sg_lang"); if (CODES.includes(s)) return s; } catch {}
  for (const l of navigator.languages || [navigator.language || ""]) {
    const c = String(l).slice(0, 2).toLowerCase().replace("iw", "he");
    if (CODES.includes(c)) return c;
  }
  return "en";
};

const I = (window.I18N = {
  langs: LANGS,
  lang: pick(),
  get info() { return LANGS.find(l => l.c === I.lang); },
  get locale() { return I.info.loc; },
  t(s, v) { const k = norm(s); return fill(I.lang === "el" ? s : M[I.lang]?.get(k) ?? s, v); },
  has(s) { return I.lang === "el" || !!M[I.lang]?.has(norm(s)); },
  with(l, fn) { const o = I.lang; I.lang = l; try { return fn(); } finally { I.lang = o; } },
  /* όνομα τόπου: ελληνικά, τοπική μετάφραση ή λατινικά */
  pname(p) { if (!p || I.lang === "el") return p?.name; const k = norm(p.name); return M[I.lang].get(k) ?? PL[p.id] ?? p.name; },
  psub(s) { if (!s || I.lang === "el") return s; return M[I.lang].get(norm(s)) ?? SUB[s] ?? s; },
  latin: id => PL[id] || "",
  subLatin: s => SUB[s] || "",
  _cb: [],
  onChange(f) { I._cb.push(f); },
  set(l) {
    if (!CODES.includes(l) || l === I.lang) return;
    I.lang = l;
    try { localStorage.setItem("sg_lang", l); } catch {}
    apply();
    I._cb.forEach(f => { try { f(l); } catch (e) { console.error(e); } });
  }
});

/* ---------- στατικά κείμενα της σελίδας ---------- */
const TXT = [], ATT = [];
const collect = () => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (/^(SCRIPT|STYLE|text)$/i.test(n.parentNode.nodeName) || !norm(n.nodeValue) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  for (let n; (n = w.nextNode());) if (M.en.has(norm(n.nodeValue))) TXT.push([n, n.nodeValue]);
  document.querySelectorAll("[placeholder],[aria-label],[alt]").forEach(el => {
    ["placeholder", "aria-label", "alt"].forEach(a => { const v = el.getAttribute(a); if (v && M.en.has(norm(v))) ATT.push([el, a, v]); });
  });
};
const apply = () => {
  const h = document.documentElement;
  h.lang = I.lang; h.dir = I.info.rtl ? "rtl" : "ltr";
  TXT.forEach(([n, o]) => { const m = o.match(/^(\s*)([\s\S]*?)(\s*)$/); n.nodeValue = m[1] + I.t(m[2]) + m[3]; });
  ATT.forEach(([el, a, o]) => el.setAttribute(a, I.t(o)));
  const box = document.getElementById("lang");
  if (box) {
    box.querySelector(".lang-btn").innerHTML = `<svg class="flag" aria-hidden="true"><use href="#fl-${I.lang}"/></svg><span>${I.lang.toUpperCase()}</span>`;
    box.querySelector(".lang-btn").setAttribute("aria-label", I.t("Γλώσσα") + ": " + I.info.n);
    box.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-current", String(b.dataset.lang === I.lang)));
  }
};

/* ---------- κουμπί γλώσσας ---------- */
const build = () => {
  const box = document.getElementById("lang");
  if (!box) return;
  const sp = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sp.setAttribute("width", "0"); sp.setAttribute("height", "0"); sp.setAttribute("aria-hidden", "true"); sp.style.position = "absolute";
  sp.innerHTML = Object.values(FLAGS).join("");
  document.body.prepend(sp);
  box.innerHTML = `<button type="button" class="lang-btn" aria-haspopup="true" aria-expanded="false"></button>
    <div class="lang-menu" hidden>${LANGS.map(l => `<button type="button" data-lang="${l.c}" lang="${l.c}"><svg class="flag" aria-hidden="true"><use href="#fl-${l.c}"/></svg><span>${l.n}</span></button>`).join("")}</div>`;
  const btn = box.querySelector(".lang-btn"), menu = box.querySelector(".lang-menu");
  const open = on => { menu.hidden = !on; btn.setAttribute("aria-expanded", String(on)); };
  btn.onclick = e => { e.stopPropagation(); open(menu.hidden); if (!menu.hidden) menu.querySelector('[aria-current="true"]')?.focus(); };
  menu.onclick = e => { const b = e.target.closest("[data-lang]"); if (!b) return; open(false); I.set(b.dataset.lang); btn.focus(); };
  document.addEventListener("click", e => { if (!box.contains(e.target)) open(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { open(false); btn.focus(); } });
};

collect();
build();
apply();
})();
