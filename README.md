# NannyTrack

A comprehensive childcare management application for parents to track nanny hours, calculate weekly pay, manage time off, and handle school schedules.

## Features

- **Dashboard**: Overview of current week's pay, time off balances, upcoming events, and year-to-date earnings
- **Weekly Hours Entry**: Log daily hours worked with different rates for single/multiple children
- **Time Off Management**: Track PTO, sick days, and unpaid time off with balance validation
- **School Schedule**: Manage days when school is closed or half days
- **Calendar View**: Unified view of all activities with visual indicators
- **Year-End Summary**: Complete compensation breakdown with bonus suggestions
- **Settings**: Configure nanny information, rates, and federal holidays

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Database**: SQLite with Drizzle ORM
- **Styling**: Tailwind CSS
- **Date Management**: date-fns
- **Development**: Turbo for fast builds

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone [repository-url]
   cd nannytrack
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database**
   ```bash
   # Generate the database schema
   npm run db:generate

   # Push schema to database
   npm run db:push

   # Seed with federal holidays and default data
   npm run db:seed
   ```

### Development

1. **Start the development server**
   ```bash
   npm run dev
   ```

2. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

3. **Initial setup**
   - Go to Settings to configure nanny information and rates
   - Add federal holidays for the current year
   - Start logging hours on the Hours page

## Database Commands

```bash
# Generate new migrations
npm run db:generate

# Push schema changes to database
npm run db:push

# Seed database with default data
npm run db:seed

# Open database studio (if available)
npm run db:studio
```

## Project Structure

```
nannytrack/
├── app/                    # Next.js app router pages
│   ├── api/               # API routes
│   ├── calendar/          # Calendar view
│   ├── hours/             # Weekly hours entry
│   ├── settings/          # Configuration
│   ├── summary/           # Year-end summary
│   ├── time-off/          # Time off management
│   └── school-schedule/   # School days management
├── components/            # Reusable UI components
├── lib/                   # Utilities and configurations
│   ├── db.ts             # Database connection
│   ├── schema.ts         # Database schema
│   ├── calculations.ts   # Pay calculation logic
│   └── validation.ts     # Form validation utilities
└── public/               # Static assets
```

## Features Overview

### Dashboard
- Current week's pay calculation
- Time off balance tracking
- Upcoming events (holidays, time off, school days)
- Year-to-date earnings summary
- Suggested bonus calculations

### Hours Management
- Weekly view (Monday-Sunday)
- Different rates for 1 child vs 2+ children
- Automatic holiday pay calculation
- Integration with time off and school schedules
- Real-time weekly pay calculation

### Time Off Management
- PTO and sick day tracking
- Balance validation (prevents overuse)
- Paid vs unpaid time off
- Year-over-year tracking

### School Schedule
- Track days when school is closed
- Half-day management
- Automatic adjustment of expected child count
- Integration with pay calculations

### Calendar View
- Monthly view with all activities
- Visual indicators for different event types
- Day detail panels with quick actions
- Month/year navigation

### Year-End Summary
- Complete compensation breakdown
- Multiple bonus calculation options
- Time off usage summary
- Monthly earnings breakdown
- Print/PDF export capability

### Settings
- Nanny profile management
- Hourly rate configuration
- PTO/sick day allowances
- Federal holiday management
- Shareable link generation

## Key Calculations

### Pay Calculation
- Regular hours: `hours × hourlyRate`
- Holiday pay: `defaultDailyHours × singleChildRate` (for paid holidays)
- PTO/Sick pay: `defaultDailyHours × singleChildRate` (if paid)
- Overtime: Currently not implemented (future enhancement)

### Time Off Balances
- PTO: Tracks against annual allowance
- Sick days: Tracks against annual allowance
- Unpaid time off: Unlimited but tracked

### Bonus Suggestions
- 10% of gross annual pay
- One week's equivalent pay
- Two weeks' equivalent pay
- Custom amount calculation

## Environment Variables

No environment variables required for basic operation. The app uses SQLite for local data storage.

## Deployment

### Local Production Build
```bash
npm run build
npm start
```

### Production Considerations
- Configure a production database (PostgreSQL recommended)
- Set up proper environment variables for database connection
- Configure backup strategy for data
- Set up SSL/HTTPS for production use

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests (if available)
5. Submit a pull request

## License

This project is for personal use. Please respect intellectual property rights.

## Support

For issues or questions:
1. Check the GitHub issues page
2. Create a new issue with detailed description
3. Include steps to reproduce any bugs

## Future Enhancements

- Mobile app (React Native)
- Overtime calculation rules
- Tax document generation
- Multiple nanny support
- Advanced reporting and analytics
- Calendar integration (Google Calendar, etc.)
- Automated backups
- User authentication and multi-family support
