export const books = [
  { title: 'Engineering Mathematics', field: 'Mathematics', code: 'MA', color: 'indigo', description: 'Explore calculus, linear algebra and mathematical methods for engineering study.' },
  { title: 'Electrical Circuits', field: 'Electrical', code: 'EE', color: 'copper', description: 'A study pathway through circuit laws, networks and electrical fundamentals.' },
  { title: 'Engineering Mechanics', field: 'Mechanical', code: 'ME', color: 'teal', description: 'Review statics, dynamics and the principles of engineering mechanics.' },
  { title: 'Data Structures', field: 'Computer Science', code: 'CS', color: 'plum', description: 'Study common data structures and the algorithms used to work with them.' },
  { title: 'Structural Analysis', field: 'Civil', code: 'CE', color: 'slate', description: 'Explore the analysis of structures and their response to loads.' },
  { title: 'Thermodynamics', field: 'Mechanical', code: 'ME', color: 'ochre', description: 'Review energy, heat and the laws of thermodynamics.' }
]
export type Book = typeof books[number]
export const services = [
  { title: 'Reading room', text: 'A dedicated reading room for students and faculty on working days.', icon: 'reading' },
  { title: 'Digital journals', text: 'Access e-journals and e-books through DELNET and explore open resources.', icon: 'journal' },
  { title: 'Computer facility', text: 'Computers are available for academic and educational use.', icon: 'computer' },
  { title: 'Library catalogue', text: 'Consult the library catalogue for books and other materials at the library.', icon: 'catalogue' },
  { title: 'Collection displays', text: 'Books, journals and magazines are displayed to highlight updated collections.', icon: 'display' },
  { title: 'Scanning & photocopying', text: 'This facility is coming soon.', icon: 'scan' }
]
export const rules = [
  { title: 'Hours & membership', items: [
    'Reading room hours are 10:00 AM to 9:00 PM on working days. The library is closed on Sundays and government holidays.',
    'Teaching staff, non-teaching staff and students with a library card are members. A library card is compulsory for enrolled students.',
    'Lending services run Monday to Saturday, with issue and return by 5:00 PM.'
  ] },
  { title: 'Student borrowing', items: [
    'Students may borrow up to four available books for 15 days. A further 15-day renewal is available, with a maximum of two renewals when no other member has requested the book.',
    'Casual students cannot borrow books or use the reading room.',
    'Journals and magazines cannot be issued for home use. Emergency exceptions require permission from the Principal or Professor In-charge.'
  ] },
  { title: 'Lost books & clearance', items: [
    'Replace a lost book with its latest edition. The Library Committee decides cases involving out-of-print books.',
    'Return borrowed books before semester examinations. Marksheets and certificates require library clearance.'
  ] },
  { title: 'General guidelines', items: [
    'All sections operate on a closed-access basis. Deposit personal belongings at the prescribed counter and collect them on leaving. The library is not liable for loss or damage.',
    'Present a student identity card to enter the study room. Return materials issued for study before leaving.',
    'Record grievances in the library complaint register for the Library Committee.',
    'Internet use is for academic purposes with permission from the library team. Social networking and games are not permitted.',
    'The Library Committee may revise these rules as necessary.'
  ] }
]
export const staff = [
  ['Dr. Raja Gandhi', 'Professor In-charge', 'Asst. Prof., EE'],
  ['Mrs. Raushani Suman', 'Asst. Professor In-charge', 'Asst. Prof., ME'],
  ['Mr. Raushan Kumar', 'Library Staff', 'Lab Asst., ME'],
  ['Mr. Vijay Kumar', 'Library Staff', 'Lab Asst., ME'],
  ['Mr. Raushan Kumar', 'Library Staff', 'NATS Trainee']
]

