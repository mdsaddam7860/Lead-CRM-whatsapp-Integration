export interface GeoArea {
  id: string;
  name: string;
}

export interface GeoDistrict {
  id: string;
  name: string;
  areas: string[];
}

export interface GeoState {
  id: string;
  name: string;
  districts: GeoDistrict[];
}

export interface GeoCountry {
  id: string;
  name: string;
  code: string;
  flag: string;
  states: GeoState[];
}

export const GEO_HIERARCHY: GeoCountry[] = [
  {
    id: 'IN',
    name: 'India',
    code: '+91',
    flag: '🇮🇳',
    states: [
      {
        id: 'UP',
        name: 'Uttar Pradesh',
        districts: [
          {
            id: 'noida',
            name: 'Noida (Gautam Buddha Nagar)',
            areas: [
              'Sector 18', 'Sector 62', 'Sector 63', 'Sector 15', 'Sector 50',
              'Sector 104', 'Sector 137', 'Sector 76', 'Sector 128', 'Sector 135',
              'Sector 16', 'Sector 12', 'Sector 22', 'Sector 51', 'Sector 75',
              'Greater Noida West', 'Noida Extension', 'Pari Chowk Greater Noida',
              'Knowledge Park Greater Noida', 'Alpha 1 Greater Noida'
            ],
          },
          {
            id: 'lucknow',
            name: 'Lucknow',
            areas: [
              'Gomti Nagar', 'Hazratganj', 'Alambagh', 'Indira Nagar', 'Mahanagar',
              'Aliganj', 'Charbagh', 'Chowk', 'Vibhuti Khand', 'Jankipuram',
              'Ashiyana', 'Vikas Nagar', 'Faizabad Road', 'Amar Shaheed Path'
            ],
          },
          {
            id: 'ghaziabad',
            name: 'Ghaziabad',
            areas: [
              'Indirapuram', 'Vaishali', 'Kaushambi', 'Raj Nagar Extension',
              'Crossings Republik', 'Vasundhara', 'Ravi Nagar', 'Loni Road',
              'Sanjay Nagar', 'Kavi Nagar', 'Sahibabad'
            ],
          },
          {
            id: 'kanpur',
            name: 'Kanpur',
            areas: [
              'Civil Lines', 'Swaroop Nagar', 'Kakadeo', 'Kidwai Nagar',
              'Govind Nagar', 'Mall Road', 'Sharda Nagar', 'Kalyanpur'
            ],
          },
          {
            id: 'varanasi',
            name: 'Varanasi',
            areas: [
              'Assi Ghat', 'Lanka', 'Sigra', 'Bhelupur', 'Cantt Area',
              'Shivpur', 'Rathyatra', 'Pandeypur', 'Godowlia', 'Sarnath'
            ],
          },
          {
            id: 'agra',
            name: 'Agra',
            areas: [
              'Sanjay Place', 'Tajganj', 'Kamla Nagar', 'Dayalbagh',
              'Shahganj', 'Sadar Bazaar', 'MG Road', 'Bodla'
            ],
          },
          {
            id: 'prayagraj',
            name: 'Prayagraj (Allahabad)',
            areas: [
              'Civil Lines', 'Katra', 'Georgetown', 'Ashok Nagar',
              'Tagore Town', 'Naini', 'Jhusi', 'Alopibagh'
            ],
          },
          {
            id: 'meerut',
            name: 'Meerut',
            areas: [
              'Shastri Nagar', 'Ganga Nagar', 'Abu Lane', 'Modipuram',
              'Delhi Road', 'Saket', 'Suraj Kund'
            ],
          },
          {
            id: 'gorakhpur',
            name: 'Gorakhpur',
            areas: [
              'Golghar', 'Medical College Road', 'Civil Lines', 'Mohaddipur',
              'Taramandal', 'Shahpur', 'Asuran Chowk'
            ],
          },
          {
            id: 'bareilly',
            name: 'Bareilly',
            areas: [
              'Civil Lines', 'Rajendra Nagar', 'DD Puram', 'Pilibhit Bypass Road',
              'Subhash Nagar', 'Cantonment'
            ],
          },
          {
            id: 'aligarh',
            name: 'Aligarh',
            areas: [
              'AMU Area', 'Civil Lines', 'Ramghat Road', 'Marris Road',
              'Centre Point', 'Gulaithi Road'
            ],
          },
          {
            id: 'mathura',
            name: 'Mathura',
            areas: [
              'Krishna Nagar', 'Vrindavan Road', 'Highway Area', 'Dampier Nagar',
              'Bhuteshwar', 'Govardhan Road'
            ],
          },
        ],
      },
      {
        id: 'BR',
        name: 'Bihar',
        districts: [
          {
            id: 'patna',
            name: 'Patna',
            areas: [
              'Boring Road', 'Kankarbagh', 'Bailey Road', 'Patliputra Colony',
              'Rajendra Nagar', 'Fraser Road', 'Exhibition Road', 'Anisabad',
              'Danapur', 'Saguna More', 'Ashok Rajpath', 'Kurji', 'Raja Bazar',
              'Gola Road', 'Ashiana Nagar', 'Rukanpura', 'Gandhi Maidan Area',
              'Buddha Colony', 'SK Nagar', 'Khagaul', 'Phulwari Sharif'
            ],
          },
          {
            id: 'gaya',
            name: 'Gaya',
            areas: [
              'Bodh Gaya', 'AP Colony', 'Civil Lines', 'Rampur',
              'Chandauti', 'Delha', 'GB Road', 'Swarajpuri Road'
            ],
          },
          {
            id: 'muzaffarpur',
            name: 'Muzaffarpur',
            areas: [
              'Motijheel', 'Mithanpura', 'Maripur', 'Kalambagh Road',
              'Brahampura', 'Ahiyapur', 'Zero Mile Muzaffarpur', 'Juran Chapra',
              'Bela Industrial Area', 'Kalyani Chowk'
            ],
          },
          {
            id: 'bhagalpur',
            name: 'Bhagalpur',
            areas: [
              'Zero Mile Bhagalpur', 'Tilkamanjhi', 'Adampur', 'Sujaganj',
              'Mirjanhat', 'Aliganj', 'Khanjarpur', 'Barari'
            ],
          },
          {
            id: 'darbhanga',
            name: 'Darbhanga',
            areas: [
              'Laheriasarai', 'Tower Chowk', 'Donar', 'Benta',
              'Allpatti', 'DMCH Road', 'Kathalbari', 'Mithila University Area',
              'Benta Chowk', 'Pojha Chowk'
            ],
          },
          {
            id: 'rohtas',
            name: 'Rohtas (Sasaram)',
            areas: [
              'Sasaram Town', 'Dehri-on-Sone', 'Bikramganj', 'Dalmianagar',
              'Gaurakshani', 'Karamchat', 'Old GT Road'
            ],
          },
          {
            id: 'vaishali',
            name: 'Vaishali (Hajipur)',
            areas: [
              'Hajipur Town', 'Hajipur Industrial Area', 'Cinema Road',
              'Dakbangla Road', 'Yadav Chowk', 'Konhara Ghat Road', 'Paswan Chowk'
            ],
          },
          {
            id: 'begusarai',
            name: 'Begusarai',
            areas: [
              'Barauni', 'Har-har Mahadev Chowk', 'Power House Chowk',
              'Town Area', 'Zero Mile Begusarai', 'IOCL Township'
            ],
          },
          {
            id: 'purnia',
            name: 'Purnia',
            areas: [
              'Line Bazar', 'Bhatta Bazar', 'Gulabbagh', 'Madhubani Purnia',
              'Khuskibagh', 'Bus Stand Area'
            ],
          },
          {
            id: 'samastipur',
            name: 'Samastipur',
            areas: [
              'Tajpur Road', 'Mohanpur', 'Kashipur', 'Station Road',
              'Pusa Road', 'Magardahi'
            ],
          },
          {
            id: 'nalanda',
            name: 'Nalanda (Bihar Sharif)',
            areas: [
              'Bihar Sharif Town', 'Rajgir', 'Ranchi Road', 'Hospital Road',
              'Sohsarai', 'Ramchandrapur'
            ],
          },
        ],
      },
      {
        id: 'DL',
        name: 'Delhi NCR',
        districts: [
          {
            id: 'new-delhi',
            name: 'New Delhi & South Delhi',
            areas: [
              'Connaught Place', 'South Extension', 'Lajpat Nagar', 'Saket',
              'Green Park', 'Hauz Khas', 'Vasant Kunj', 'Greater Kailash',
              'Malviya Nagar', 'Nehru Place', 'Defence Colony'
            ],
          },
          {
            id: 'west-delhi',
            name: 'West Delhi & Dwarka',
            areas: [
              'Dwarka Sector 6', 'Dwarka Sector 12', 'Dwarka Sector 21',
              'Rajouri Garden', 'Punjabi Bagh', 'Janakpuri', 'Tilak Nagar',
              'Patel Nagar', 'Uttam Nagar', 'Vikas Puri'
            ],
          },
          {
            id: 'north-delhi',
            name: 'North Delhi & Rohini',
            areas: [
              'Rohini Sector 7', 'Rohini Sector 13', 'Rohini Sector 24',
              'Pitampura', 'Model Town', 'Civil Lines', 'Shalimar Bagh',
              'Ashok Vihar', 'Kamla Nagar', 'Mukherjee Nagar'
            ],
          },
          {
            id: 'east-delhi',
            name: 'East Delhi',
            areas: [
              'Laxmi Nagar', 'Preet Vihar', 'Mayur Vihar Phase 1',
              'Mayur Vihar Phase 2', 'Nirman Vihar', 'Shahdara', 'Karkardooma'
            ],
          },
          {
            id: 'gurugram',
            name: 'Gurugram (Gurgaon)',
            areas: [
              'Cyber City', 'Golf Course Road', 'Golf Course Extension',
              'Sector 29', 'Sohna Road', 'MG Road', 'DLF Phase 1',
              'DLF Phase 2', 'DLF Phase 3', 'DLF Phase 4', 'DLF Phase 5',
              'Sector 56', 'Sector 14', 'Sector 57', 'Udyog Vihar'
            ],
          },
          {
            id: 'faridabad',
            name: 'Faridabad',
            areas: [
              'Sector 15', 'Sector 16', 'NIT Faridabad', 'Greater Faridabad',
              'Green Field Colony', 'Surajkund Road', 'Sector 21'
            ],
          },
        ],
      },
      {
        id: 'MH',
        name: 'Maharashtra',
        districts: [
          {
            id: 'mumbai',
            name: 'Mumbai',
            areas: [
              'Bandra West', 'Andheri East', 'Andheri West', 'Juhu', 'Powai',
              'Lower Parel', 'Worli', 'Borivali West', 'Dadar West', 'Malad West',
              'Kandivali West', 'Nariman Point', 'Goregaon East', 'Santacruz West', 'BKC'
            ],
          },
          {
            id: 'pune',
            name: 'Pune',
            areas: [
              'Kothrud', 'Hinjewadi Phase 1', 'Hinjewadi Phase 2', 'Viman Nagar',
              'Baner', 'Wakad', 'Koregaon Park', 'Hadapsar', 'Shivaji Nagar',
              'Magarpatta City', 'Aundh', 'Pimpri', 'Chinchwad', 'Kalyani Nagar'
            ],
          },
          {
            id: 'thane',
            name: 'Thane',
            areas: [
              'Ghodbunder Road', 'Majiwada', 'Vartak Nagar', 'Naupada',
              'Wagle Industrial Estate', 'Kolshet Road', 'Hiranandani Estate'
            ],
          },
          {
            id: 'navi-mumbai',
            name: 'Navi Mumbai',
            areas: [
              'Vashi', 'Nerul', 'Belapur', 'Kharghar', 'Panvel',
              'Airoli', 'Kopar Khairane', 'Sanpada', 'Seawoods'
            ],
          },
          {
            id: 'nagpur',
            name: 'Nagpur',
            areas: [
              'Dharampeth', 'Ramdaspeth', 'Sitabuldi', 'Sadar',
              'Wardha Road', 'Manish Nagar', 'Civil Lines Nagpur'
            ],
          },
          {
            id: 'nashik',
            name: 'Nashik',
            areas: [
              'College Road', 'Gangapur Road', 'Indira Nagar', 'CIDCO Nashik',
              'Panchavati', 'Satpur MIDC', 'Ambad MIDC'
            ],
          },
        ],
      },
      {
        id: 'KA',
        name: 'Karnataka',
        districts: [
          {
            id: 'bengaluru',
            name: 'Bengaluru (Bangalore)',
            areas: [
              'Koramangala', 'Indiranagar', 'HSR Layout', 'Whitefield',
              'Electronic City', 'Jayanagar', 'JP Nagar', 'MG Road',
              'Marathahalli', 'Bellandur', 'Hebbal', 'Bannerghatta Road',
              'BTM Layout', 'Sarjapur Road', 'Rajajinagar', 'Malleshwaram'
            ],
          },
          {
            id: 'mysuru',
            name: 'Mysuru (Mysore)',
            areas: [
              'Gokulam', 'Vijayanagar', 'Jayalakshmipuram', 'Kuvempunagar',
              'Saraswathipuram', 'Hebbal Industrial Area'
            ],
          },
          {
            id: 'mangaluru',
            name: 'Mangaluru',
            areas: [
              'Kadri', 'Bejai', 'Lalbagh', 'Hampankatta', 'Surathkal', 'Kankanady'
            ],
          },
        ],
      },
      {
        id: 'TG',
        name: 'Telangana',
        districts: [
          {
            id: 'hyderabad',
            name: 'Hyderabad',
            areas: [
              'Hitec City', 'Gachibowli', 'Banjara Hills', 'Jubilee Hills',
              'Madhapur', 'Kukatpally', 'Secunderabad', 'Kondapur',
              'Begumpet', 'Ameerpet', 'Manikonda', 'Kothapet', 'Miyapur'
            ],
          },
          {
            id: 'warangal',
            name: 'Warangal',
            areas: [
              'Hanamkonda', 'Kazipet', 'Subedari', 'Nayeem Nagar', 'Hunter Road'
            ],
          },
        ],
      },
      {
        id: 'GJ',
        name: 'Gujarat',
        districts: [
          {
            id: 'ahmedabad',
            name: 'Ahmedabad',
            areas: [
              'SG Highway', 'Satellite', 'Vastrapur', 'Navrangpura', 'Bodakdev',
              'Prahlad Nagar', 'Maninagar', 'Chandkheda', 'Bopal', 'Sindhu Bhavan Road'
            ],
          },
          {
            id: 'surat',
            name: 'Surat',
            areas: [
              'Vesu', 'Adajan', 'Varachha', 'Piplod', 'Ghod Dod Road',
              'Pal', 'Katargam', 'Ring Road Surat'
            ],
          },
          {
            id: 'vadodara',
            name: 'Vadodara (Baroda)',
            areas: [
              'Alkapuri', 'Akota', 'Gotri', 'Sayajigunj', 'Manjalpur',
              'Vasna Road', 'Fatehgunj', 'Karelibaug'
            ],
          },
        ],
      },
      {
        id: 'RJ',
        name: 'Rajasthan',
        districts: [
          {
            id: 'jaipur',
            name: 'Jaipur',
            areas: [
              'Malviya Nagar', 'Vaishali Nagar', 'Mansarovar', 'C Scheme',
              'Raja Park', 'Tonk Road', 'MI Road', 'Jagatpura', 'Ajmer Road'
            ],
          },
          {
            id: 'jodhpur',
            name: 'Jodhpur',
            areas: [
              'Sardarpura', 'Ratanada', 'Shastri Nagar', 'Paota', 'Pal Road'
            ],
          },
          {
            id: 'udaipur',
            name: 'Udaipur',
            areas: [
              'Fatehpura', 'Sukher', 'Panchwati', 'Hiran Magri', 'Madhuban'
            ],
          },
        ],
      },
      {
        id: 'WB',
        name: 'West Bengal',
        districts: [
          {
            id: 'kolkata',
            name: 'Kolkata',
            areas: [
              'Salt Lake Sector 5', 'Park Street', 'New Town Action Area 1',
              'Ballygunge', 'Behala', 'Alipore', 'Gariahat', 'Dum Dum',
              'Howrah Station Area', 'Rajarhat', 'Lake Town', 'Shyambazar'
            ],
          },
        ],
      },
      {
        id: 'PB',
        name: 'Punjab & Chandigarh',
        districts: [
          {
            id: 'chandigarh-tricity',
            name: 'Chandigarh Tricity',
            areas: [
              'Sector 17', 'Sector 35', 'Sector 22', 'Sector 8', 'Sector 9',
              'Mohali Phase 7', 'Mohali Phase 8', 'Panchkula Sector 7',
              'Panchkula Sector 20', 'Zirakpur VIP Road'
            ],
          },
          {
            id: 'ludhiana',
            name: 'Ludhiana',
            areas: [
              'Model Town', 'Civil Lines', 'Sarabha Nagar', 'Ferozepur Road',
              'BRS Nagar', 'Pakhowal Road'
            ],
          },
        ],
      },
      {
        id: 'MP',
        name: 'Madhya Pradesh',
        districts: [
          {
            id: 'indore',
            name: 'Indore',
            areas: [
              'Vijay Nagar', 'Palasia', 'AB Road', 'Bhawar Kuan',
              'Rajwada', 'Geeta Bhavan', 'Mahalaxmi Nagar', 'Bicholi Mardana'
            ],
          },
          {
            id: 'bhopal',
            name: 'Bhopal',
            areas: [
              'MP Nagar Zone 1', 'MP Nagar Zone 2', 'Arera Colony',
              'Kolar Road', 'Shahpura', 'Hoshangabad Road', 'Malviya Nagar Bhopal'
            ],
          },
        ],
      },
      {
        id: 'TN',
        name: 'Tamil Nadu',
        districts: [
          {
            id: 'chennai',
            name: 'Chennai',
            areas: [
              'T Nagar', 'Anna Nagar', 'Adyar', 'Velachery', 'OMR (IT Corridor)',
              'Guindy', 'Mylapore', 'Nungambakkam', 'Alwarpet', 'Porur'
            ],
          },
          {
            id: 'coimbatore',
            name: 'Coimbatore',
            areas: [
              'RS Puram', 'Gandhipuram', 'Peelamedu', 'Saibaba Colony',
              'Race Course', 'Avinashi Road'
            ],
          },
        ],
      },
      {
        id: 'KL',
        name: 'Kerala',
        districts: [
          {
            id: 'kochi',
            name: 'Kochi (Cochin)',
            areas: [
              'Kakkanad (Infopark)', 'Edappally', 'MG Road Kochi',
              'Marine Drive', 'Palarivattom', 'Fort Kochi', 'Kaloor'
            ],
          },
          {
            id: 'thiruvananthapuram',
            name: 'Thiruvananthapuram (Trivandrum)',
            areas: [
              'Technopark Area', 'Kowdiar', 'Pattom', 'Kazhakkoottam', 'Vellayambalam'
            ],
          },
        ],
      },
      {
        id: 'JH',
        name: 'Jharkhand',
        districts: [
          {
            id: 'ranchi',
            name: 'Ranchi',
            areas: [
              'Main Road', 'Lalpur', 'Doranda', 'Harmu Housing Colony',
              'Bariatu', 'Hinoo', 'Kanke Road', 'Ratu Road'
            ],
          },
          {
            id: 'jamshedpur',
            name: 'Jamshedpur (Tatanagar)',
            areas: [
              'Bistupur', 'Sakchi', 'Kadma', 'Sonari', 'Telco Colony', 'Golmuri'
            ],
          },
          {
            id: 'dhanbad',
            name: 'Dhanbad',
            areas: [
              'Bank More', 'Hirapur', 'Saraidhela', 'Govindpur', 'Steel Gate'
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'US',
    name: 'United States',
    code: '+1',
    flag: '🇺🇸',
    states: [
      {
        id: 'NY',
        name: 'New York',
        districts: [
          {
            id: 'nyc',
            name: 'New York City',
            areas: [
              'Manhattan Midtown', 'Manhattan Downtown', 'Brooklyn Williamsburg',
              'Queens Astoria', 'Upper East Side', 'SoHo', 'Financial District'
            ],
          },
          {
            id: 'buffalo',
            name: 'Buffalo',
            areas: ['Downtown Buffalo', 'Elmwood Village', 'North Buffalo'],
          },
        ],
      },
      {
        id: 'CA',
        name: 'California',
        districts: [
          {
            id: 'los-angeles',
            name: 'Los Angeles',
            areas: ['Downtown LA', 'Hollywood', 'Santa Monica', 'Beverly Hills', 'Pasadena'],
          },
          {
            id: 'san-francisco',
            name: 'San Francisco & Bay Area',
            areas: ['Financial District', 'SoMa', 'Mission District', 'Silicon Valley Palo Alto', 'San Jose Downtown'],
          },
        ],
      },
      {
        id: 'TX',
        name: 'Texas',
        districts: [
          {
            id: 'houston',
            name: 'Houston',
            areas: ['Downtown Houston', 'Galleria', 'The Woodlands', 'Midtown Houston'],
          },
          {
            id: 'austin',
            name: 'Austin',
            areas: ['Downtown Austin', 'Domain', 'South Congress', 'East Austin'],
          },
          {
            id: 'dallas',
            name: 'Dallas - Fort Worth',
            areas: ['Downtown Dallas', 'Uptown', 'Plano Legacy', 'Frisco'],
          },
        ],
      },
      {
        id: 'FL',
        name: 'Florida',
        districts: [
          {
            id: 'miami',
            name: 'Miami',
            areas: ['Brickell', 'Downtown Miami', 'South Beach', 'Coral Gables', 'Wynwood'],
          },
          {
            id: 'orlando',
            name: 'Orlando',
            areas: ['Downtown Orlando', 'Lake Nona', 'Winter Park', 'Metrowest'],
          },
        ],
      },
    ],
  },
  {
    id: 'AE',
    name: 'United Arab Emirates',
    code: '+971',
    flag: '🇦🇪',
    states: [
      {
        id: 'DXB',
        name: 'Dubai',
        districts: [
          {
            id: 'dubai-city',
            name: 'Dubai Metropolitan',
            areas: [
              'Downtown Dubai', 'Dubai Marina', 'Business Bay', 'Deira',
              'Bur Dubai', 'Jumeirah Lakes Towers (JLT)', 'Al Barsha',
              'Dubai Silicon Oasis', 'Al Quoz Industrial', 'Palm Jumeirah'
            ],
          },
        ],
      },
      {
        id: 'AUH',
        name: 'Abu Dhabi',
        districts: [
          {
            id: 'abu-dhabi-city',
            name: 'Abu Dhabi City',
            areas: ['Corniche Area', 'Al Reem Island', 'Yas Island', 'Al Khalidiya', 'Mussafah Industrial'],
          },
        ],
      },
      {
        id: 'SHJ',
        name: 'Sharjah',
        districts: [
          {
            id: 'sharjah-city',
            name: 'Sharjah City',
            areas: ['Al Majaz', 'Al Nahda Sharjah', 'Al Taawun', 'Muwailih Commercial'],
          },
        ],
      },
    ],
  },
  {
    id: 'GB',
    name: 'United Kingdom',
    code: '+44',
    flag: '🇬🇧',
    states: [
      {
        id: 'ENG',
        name: 'England',
        districts: [
          {
            id: 'london',
            name: 'Greater London',
            areas: [
              'City of London', 'Westminster', 'Canary Wharf', 'Camden',
              'Kensington & Chelsea', 'Soho', 'Greenwich', 'Shoreditch'
            ],
          },
          {
            id: 'manchester',
            name: 'Manchester',
            areas: ['City Centre', 'Salford Quays', 'Didsbury', 'Deansgate', 'Northern Quarter'],
          },
          {
            id: 'birmingham',
            name: 'Birmingham',
            areas: ['City Centre', 'Edgbaston', 'Digbeth', 'Jewellery Quarter', 'Solihull'],
          },
        ],
      },
    ],
  },
  {
    id: 'CA-COUNTRY',
    name: 'Canada',
    code: '+1',
    flag: '🇨🇦',
    states: [
      {
        id: 'ON',
        name: 'Ontario',
        districts: [
          {
            id: 'toronto',
            name: 'Greater Toronto Area',
            areas: ['Downtown Toronto', 'North York', 'Mississauga', 'Brampton', 'Scarborough', 'Markham'],
          },
        ],
      },
      {
        id: 'BC',
        name: 'British Columbia',
        districts: [
          {
            id: 'vancouver',
            name: 'Metro Vancouver',
            areas: ['Downtown Vancouver', 'Richmond', 'Burnaby', 'Surrey', 'Kitsilano'],
          },
        ],
      },
    ],
  },
  {
    id: 'AU',
    name: 'Australia',
    code: '+61',
    flag: '🇦🇺',
    states: [
      {
        id: 'NSW',
        name: 'New South Wales',
        districts: [
          {
            id: 'sydney',
            name: 'Sydney Metropolitan',
            areas: ['Sydney CBD', 'Parramatta', 'North Sydney', 'Surry Hills', 'Bondi', 'Chatswood'],
          },
        ],
      },
      {
        id: 'VIC',
        name: 'Victoria',
        districts: [
          {
            id: 'melbourne',
            name: 'Melbourne Metropolitan',
            areas: ['Melbourne CBD', 'Southbank', 'Docklands', 'Richmond', 'St Kilda', 'Carlton'],
          },
        ],
      },
    ],
  },
];
