<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Réservations</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez l'agenda du salon avec FullCalendar.</p>
      </div>
      <button class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:calendar-plus" class="w-4 h-4" /> Ajouter RDV
      </button>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      
      <!-- FullCalendar Section -->
      <div class="p-6">
        <ClientOnly>
          <div v-if="reservationStore.loading" class="flex justify-center py-12">
            <Icon name="lucide:loader-2" class="w-8 h-8 animate-spin text-[#9a6642]" />
          </div>
          <FullCalendar v-else :options="calendarOptions" class="custom-calendar" />
        </ClientOnly>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useReservationStore } from '~/stores/reservation';
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import frLocale from '@fullcalendar/core/locales/fr';
import Swal from 'sweetalert2';

definePageMeta({
  layout: 'dashboard'
})

const reservationStore = useReservationStore();

onMounted(() => {
  reservationStore.fetchReservations();
});

const getEventColor = (status) => {
  const colors = {
    'pending': '#eab308', // yellow
    'confirmed': '#3b82f6', // blue
    'completed': '#22c55e', // green
    'cancelled': '#ef4444' // red
  };
  return colors[status] || '#9a6642';
};

const getStatusLabel = (status) => {
  const labels = {
    'pending': 'En attente',
    'confirmed': 'Confirmé',
    'completed': 'Terminé',
    'cancelled': 'Annulé'
  };
  return labels[status] || status;
};

const calendarEvents = computed(() => {
  return reservationStore.reservations.map(res => {
    // Si la date vient de 'scheduled_at' ou 'reservation_date' + 'reservation_time'
    const startStr = res.scheduled_at ? res.scheduled_at : `${res.reservation_date}T${res.reservation_time}`;
    const start = new Date(startStr);
    const end = new Date(start.getTime() + (60 * 60 * 1000)); // Par défaut +1h (à adapter selon le service)
    
    const clientName = res.client ? `${res.client.first_name} ${res.client.last_name}` : 'Client Inconnu';
    const serviceName = res.service ? res.service.name : 'Rendez-vous';

    return {
      id: res.id,
      title: `${clientName} - ${serviceName}`,
      start: start,
      end: end,
      backgroundColor: getEventColor(res.status),
      borderColor: getEventColor(res.status),
      extendedProps: {
        status: res.status,
        statusLabel: getStatusLabel(res.status),
        client: clientName,
        service: serviceName,
        price: res.total_price
      }
    };
  });
});

const handleEventClick = (info) => {
  const event = info.event;
  const props = event.extendedProps;
  
  Swal.fire({
    title: props.service,
    html: `
      <div class="text-left mt-4 space-y-2">
        <p><strong>Client:</strong> ${props.client}</p>
        <p><strong>Heure:</strong> ${event.start.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - ${event.end.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
        <p><strong>Statut:</strong> <span class="uppercase text-[10px] font-bold tracking-widest p-1 rounded text-white" style="background-color: ${event.backgroundColor}">${props.statusLabel}</span></p>
      </div>
    `,
    icon: 'info',
    showCancelButton: true,
    confirmButtonText: 'Marquer Terminé',
    cancelButtonText: 'Fermer',
    confirmButtonColor: '#22c55e'
  }).then(async (result) => {
    if (result.isConfirmed) {
       await reservationStore.updateReservationStatus(event.id, 'completed');
       if (import.meta.client) {
         const toastr = (await import('toastr')).default;
         toastr.success('Rendez-vous terminé !', 'Succès');
       }
    }
  });
};

const calendarOptions = computed(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'timeGridWeek',
  locale: frLocale,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay'
  },
  events: calendarEvents.value,
  eventClick: handleEventClick,
  slotMinTime: '08:00:00', // Heure d'ouverture
  slotMaxTime: '21:00:00', // Heure de fermeture
  allDaySlot: false,
  height: 'auto',
  eventTimeFormat: {
    hour: '2-digit',
    minute: '2-digit',
    meridiem: false
  }
}));

</script>

<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');

/* Styles pour intégrer FullCalendar au design "Luxe" */
.custom-calendar {
  font-family: 'Montserrat', sans-serif;
}
.custom-calendar .fc-toolbar-title {
  font-family: 'Cormorant Garamond', serif;
  font-style: italic;
  font-weight: 700;
  color: #1a1208;
  font-size: 1.5rem !important;
}
html.dark .custom-calendar .fc-toolbar-title {
  color: #faf8f5;
}
.custom-calendar .fc-button-primary {
  background-color: #1a1208 !important;
  border-color: #1a1208 !important;
  border-radius: 0 !important;
  text-transform: uppercase;
  font-size: 10px !important;
  font-weight: bold;
  letter-spacing: 0.1em;
  transition: all 0.3s ease;
}
html.dark .custom-calendar .fc-button-primary {
  background-color: #faf8f5 !important;
  border-color: #faf8f5 !important;
  color: #1a1208 !important;
}
.custom-calendar .fc-button-primary:hover {
  background-color: #9a6642 !important;
  border-color: #9a6642 !important;
  color: white !important;
}
.custom-calendar .fc-button-active {
  background-color: #9a6642 !important;
  border-color: #9a6642 !important;
}
.custom-calendar .fc-col-header-cell {
  background-color: #faf8f5;
  padding: 10px 0;
  border-color: #e8ddd4 !important;
}
html.dark .custom-calendar .fc-col-header-cell {
  background-color: #0a0a0a;
  border-color: rgba(154, 102, 66, 0.2) !important;
}
.custom-calendar .fc-theme-standard td, .custom-calendar .fc-theme-standard th {
  border-color: #e8ddd4;
}
html.dark .custom-calendar .fc-theme-standard td, html.dark .custom-calendar .fc-theme-standard th {
  border-color: rgba(154, 102, 66, 0.2);
}
.custom-calendar .fc-event {
  border-radius: 4px;
  padding: 2px 4px;
  cursor: pointer;
  transition: transform 0.2s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}
.custom-calendar .fc-event:hover {
  transform: scale(1.02);
  z-index: 10;
}
</style>
