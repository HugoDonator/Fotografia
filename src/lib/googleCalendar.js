// Google Calendar Service
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest'
const SCOPES = 'https://www.googleapis.com/auth/calendar'

let tokenClient = null
let gapiInited = false
let gisInited = false

// Load Google API script
export const loadGoogleApi = () => {
    return new Promise((resolve, reject) => {
        if (window.gapi) {
            resolve()
            return
        }

        const script = document.createElement('script')
        script.src = 'https://apis.google.com/js/api.js'
        script.async = true
        script.defer = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Failed to load Google API'))
        document.head.appendChild(script)
    })
}

// Load Google Identity Services
export const loadGoogleIdentity = () => {
    return new Promise((resolve, reject) => {
        if (window.google?.accounts) {
            resolve()
            return
        }

        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.onload = () => resolve()
        script.onerror = () => reject(new Error('Failed to load Google Identity'))
        document.head.appendChild(script)
    })
}

// Initialize GAPI client
export const initializeGapi = async () => {
    await loadGoogleApi()

    return new Promise((resolve, reject) => {
        window.gapi.load('client', async () => {
            try {
                await window.gapi.client.init({
                    apiKey: GOOGLE_API_KEY,
                    discoveryDocs: [DISCOVERY_DOC],
                })
                gapiInited = true
                resolve()
            } catch (error) {
                reject(error)
            }
        })
    })
}

// Initialize GIS token client
export const initializeGis = async () => {
    await loadGoogleIdentity()

    return new Promise((resolve) => {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: GOOGLE_CLIENT_ID,
            scope: SCOPES,
            callback: '', // Will be set later
        })
        gisInited = true
        resolve()
    })
}

// Initialize both
export const initGoogleCalendar = async () => {
    try {
        await Promise.all([initializeGapi(), initializeGis()])
        return true
    } catch (error) {
        console.error('Error initializing Google Calendar:', error)
        return false
    }
}

// Check if user is signed in
export const isSignedIn = () => {
    return window.gapi?.client?.getToken() !== null
}

// Sign in to Google
export const signInToGoogle = () => {
    return new Promise((resolve, reject) => {
        if (!tokenClient) {
            reject(new Error('Token client not initialized'))
            return
        }

        tokenClient.callback = async (response) => {
            if (response.error) {
                reject(response)
                return
            }
            resolve(response)
        }

        if (window.gapi.client.getToken() === null) {
            tokenClient.requestAccessToken({ prompt: 'consent' })
        } else {
            tokenClient.requestAccessToken({ prompt: '' })
        }
    })
}

// Sign out
export const signOutFromGoogle = () => {
    const token = window.gapi.client.getToken()
    if (token !== null) {
        window.google.accounts.oauth2.revoke(token.access_token)
        window.gapi.client.setToken('')
    }
}

// Get events from Google Calendar
export const getGoogleCalendarEvents = async (timeMin, timeMax) => {
    try {
        const response = await window.gapi.client.calendar.events.list({
            calendarId: 'primary',
            timeMin: timeMin.toISOString(),
            timeMax: timeMax.toISOString(),
            showDeleted: false,
            singleEvents: true,
            orderBy: 'startTime',
        })

        return response.result.items || []
    } catch (error) {
        console.error('Error fetching Google Calendar events:', error)
        return []
    }
}

// Find specific event by title and date
export const findGoogleEvent = async (title, date) => {
    try {
        const searchDate = new Date(date)
        const timeMin = new Date(searchDate.getTime() - 5 * 60 * 1000)
        const timeMax = new Date(searchDate.getTime() + 5 * 60 * 1000)

        const events = await getGoogleCalendarEvents(timeMin, timeMax)
        return events.find(e => e.summary === title)
    } catch (error) {
        console.error('Error searching for Google Event:', error)
        return null
    }
}

// Create event in Google Calendar
export const createGoogleCalendarEvent = async (event) => {
    try {
        const googleEvent = {
            summary: event.title,
            description: event.description || '',
            start: {
                dateTime: event.startDateTime,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            end: {
                dateTime: event.endDateTime,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
        }

        const response = await window.gapi.client.calendar.events.insert({
            calendarId: 'primary',
            resource: googleEvent,
        })

        return response.result
    } catch (error) {
        console.error('Error creating Google Calendar event:', error)
        throw error
    }
}

// Update event in Google Calendar
export const updateGoogleCalendarEvent = async (eventId, event) => {
    try {
        const googleEvent = {
            summary: event.title,
            description: event.description || '',
            start: {
                dateTime: event.startDateTime,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            end: {
                dateTime: event.endDateTime,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
        }

        const response = await window.gapi.client.calendar.events.update({
            calendarId: 'primary',
            eventId: eventId,
            resource: googleEvent,
        })

        return response.result
    } catch (error) {
        console.error('Error updating Google Calendar event:', error)
        throw error
    }
}

// Delete event from Google Calendar
export const deleteGoogleCalendarEvent = async (eventId) => {
    try {
        await window.gapi.client.calendar.events.delete({
            calendarId: 'primary',
            eventId: eventId,
        })
        return true
    } catch (error) {
        console.error('Error deleting Google Calendar event:', error)
        throw error
    }
}

// Sync cita to Google Calendar
export const syncCitaToGoogle = async (cita, clienteName, planName, originalDate = null) => {
    const startDate = new Date(cita.fecha_hora)
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000) // 1 hour default

    const event = {
        title: `📸 Sesión: ${clienteName || 'Cliente'}`,
        description: `Plan: ${planName || 'N/A'}\nNotas: ${cita.notas || 'Sin notas'}`,
        startDateTime: startDate.toISOString(),
        endDateTime: endDate.toISOString(),
    }

    if (cita.google_event_id) {
        // Update existing event by ID
        try {
            return await updateGoogleCalendarEvent(cita.google_event_id, event)
        } catch (error) {
            // If event not found (404), fallback to create new one
            if (error.result?.error?.code === 404) {
                console.warn('Event not found in Google by ID, creating new one')
                return await createGoogleCalendarEvent(event)
            }
            throw error
        }
    } else {
        // No ID in DB. "Smart Link" Strategy:
        try {
            const potentialMatches = []

            // 1. Search near the NEW time (+/- 5 mins)
            const timeMinNew = new Date(startDate.getTime() - 5 * 60 * 1000)
            const timeMaxNew = new Date(startDate.getTime() + 5 * 60 * 1000)
            const eventsNew = await getGoogleCalendarEvents(timeMinNew, timeMaxNew)
            potentialMatches.push(...eventsNew)

            // 2. If originalDate provided (and different from new), search near OLD time (+/- 5 mins)
            if (originalDate) {
                const oldDate = new Date(originalDate)
                const timeDiff = Math.abs(oldDate.getTime() - startDate.getTime())
                if (timeDiff > 1000 * 60) { // Only if diff > 1 min
                    const timeMinOld = new Date(oldDate.getTime() - 5 * 60 * 1000)
                    const timeMaxOld = new Date(oldDate.getTime() + 5 * 60 * 1000)
                    const eventsOld = await getGoogleCalendarEvents(timeMinOld, timeMaxOld)
                    potentialMatches.push(...eventsOld)
                }
            }

            // Find a candidate that matches the title
            const match = potentialMatches.find(e => e.summary === event.title)

            if (match) {
                console.log('Smart Link: Found existing event, linking and updating...', match.id)
                // Update the found event (this moves it to the new time if needed)
                return await updateGoogleCalendarEvent(match.id, event)
            }
        } catch (searchError) {
            console.warn('Error searching for existing events, proceeding to create', searchError)
        }

        // Create new event if no existing match found
        return await createGoogleCalendarEvent(event)
    }
}
