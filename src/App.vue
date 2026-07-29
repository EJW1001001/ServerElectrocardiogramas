<template>
  <div class="flex flex-col min-h-screen bg-[#070b14] text-slate-100 antialiased selection:bg-indigo-500/30">
    <!-- Main Top Toolbar -->
    <AppHeader />

    <div class="flex flex-1 flex-col md:flex-row">
      <!-- Left side Navigation panel -->
      <AppSidebar />

      <!-- Main workspace -->
      <main class="flex-1 p-4 sm:p-6 overflow-y-auto max-w-7xl mx-auto w-full">
        <!-- Stats overview cards -->
        <StatsBar v-if="$route.name === 'Dashboard'" />

        <!-- Router Main Content -->
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>

    <!-- Notification Toast banner -->
    <Toast />
  </div>
</template>

<script>
import { onMounted } from 'vue';
import { useFiles } from './composables/useFiles';
import AppHeader from './components/AppHeader.vue';
import AppSidebar from './components/AppSidebar.vue';
import StatsBar from './components/StatsBar.vue';
import Toast from './components/Toast.vue';

export default {
  name: 'App',
  components: {
    AppHeader,
    AppSidebar,
    StatsBar,
    Toast
  },
  setup() {
    const { fetchFiles, fetchStats, fetchFolders } = useFiles();

    // Trigger initial fetch of system stats, folder options, and ekg files
    onMounted(() => {
      // Set initial theme
      const savedTheme = localStorage.getItem('theme') || 'medical';
      if (savedTheme === 'dark') {
        document.body.classList.add('theme-dark');
      } else {
        document.body.classList.remove('theme-dark');
      }

      fetchFiles();
      fetchStats();
      fetchFolders();
    });
  }
};
</script>

<style>
/* Smooth View Transition fade effect */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
