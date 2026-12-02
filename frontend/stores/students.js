import { defineStore } from 'pinia';
import { useApi } from '~/composables/useApi';

export function defaultFilters() {
  return {
    search: '',
    isuId: '',
    fullName: '',
    group: '',
    dormitoryNumber: '',
    room: '',
    accommodationFrom: '',
    accommodationTo: '',
    isInternational: '',
    notes: '',
    sortBy: 'isuId',
    order: 'asc',
    limit: 10,
    offset: 0
  };
}

let notificationTimer = null;

export const useStudentStore = defineStore('students', {
  state: () => ({
    notification: null,
    filters: defaultFilters()
  }),

  actions: {
    notify(message, type = 'success') {
      this.notification = { message, type };
      clearTimeout(notificationTimer);
      notificationTimer = setTimeout(() => {
        this.notification = null;
      }, 4000);
    },

    clearNotification() {
      clearTimeout(notificationTimer);
      this.notification = null;
    },

    resetFilters() {
      this.filters = defaultFilters();
    },

    async createStudent(payload) {
      const { apiFetch } = useApi();
      const created = await apiFetch('/students', {
        method: 'POST',
        body: payload
      });
      this.notify(`Student ${created.fullName} (${created.isuId}) was added`);
      clearNuxtData('students-list');
      await refreshNuxtData('students-list');
      return created;
    },

    async updateStudent(isuId, payload) {
      const { apiFetch } = useApi();
      const updated = await apiFetch(`/students/${isuId}`, {
        method: 'PATCH',
        body: payload
      });
      this.notify(`Student ${updated.fullName} (${isuId}) was updated`);
      const keys = ['students-list', `student-${isuId}`];
      clearNuxtData(keys);
      await refreshNuxtData(keys);
      return updated;
    },

    async deleteStudent(isuId) {
      const { apiFetch } = useApi();
      await apiFetch(`/students/${isuId}`, {
        method: 'DELETE'
      });
      this.notify(`Student ${isuId} was deleted`);
      clearNuxtData(['students-list', `student-${isuId}`]);
      await refreshNuxtData('students-list');
    }
  }
});

export default useStudentStore;
