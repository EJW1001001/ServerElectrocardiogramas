<template>
  <header class="glass-panel border-b border-slate-800/40 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
    <!-- Brand Info -->
    <div class="flex items-center gap-3">
      <!-- Heart icon with anim -->
      <div class="relative flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-950/60 border border-indigo-500/30 text-indigo-400">
        <svg class="w-6 h-6 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <span class="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border border-slate-900"></span>
      </div>
      <div>
        <h1 class="text-lg font-bold tracking-tight text-slate-100 flex items-center gap-1.5 font-display">
          ECG Manager
        </h1>
      </div>
    </div>

    <!-- Right-aligned stats & connection details -->
    <div class="flex items-center gap-4 relative">
      <div class="hidden sm:flex flex-col text-right">
        <span class="text-xs font-semibold text-slate-300">Servidor Activo</span>
        <span class="text-[10px] text-slate-500 font-mono">FTP: 2121 | HTTP: 4000</span>
      </div>
      
      <!-- Theme Switcher Button -->
      <button 
        @click="toggleTheme" 
        class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-300 hover:text-indigo-300 border border-slate-700 transition-all cursor-pointer focus:outline-none"
        title="Cambiar tema"
      >
        <!-- Sun icon (for dark mode active, to switch to medical) -->
        <svg v-if="isDark" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
        </svg>
        <!-- Moon icon (for medical mode active, to switch to dark) -->
        <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      </button>

      <!-- User Avatar Button -->
      <button 
        @click="toggleMenu"
        class="flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 active:bg-slate-900 border border-slate-700 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-300 text-sm font-semibold cursor-pointer transition-all focus:outline-none"
      >
        S
      </button>

      <!-- Dropdown Menu -->
      <transition name="slide-fade">
        <div v-if="menuOpen" class="absolute right-0 top-11 w-48 rounded-xl glass-panel border border-slate-800/80 shadow-2xl p-2 z-50 flex flex-col gap-0.5">
          <div class="px-3 py-2 border-b border-slate-800/50 mb-1">
            <p class="text-xs font-bold text-slate-200">Soporte ECG</p>
            <p class="text-[9px] text-slate-500">Administrador</p>
          </div>

          <router-link to="/credentials" @click="menuOpen = false" class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-350 hover:bg-indigo-950/40 hover:text-indigo-300 border border-transparent hover:border-indigo-500/10 transition-all cursor-pointer">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m-9 8a2 2 0 012-2m7-3a6 6 0 11-12 0 6 6 0 0112 0z" />
            </svg>
            Credenciales FTP
          </router-link>
        </div>
      </transition>
    </div>
  </header>
</template>

<script>
import { ref, onMounted } from 'vue';

export default {
  name: 'AppHeader',
  setup() {
    const menuOpen = ref(false);
    const isDark = ref(false);

    const toggleMenu = () => {
      menuOpen.value = !menuOpen.value;
    };

    const toggleTheme = () => {
      isDark.value = !isDark.value;
      if (isDark.value) {
        document.body.classList.add('theme-dark');
        localStorage.setItem('theme', 'dark');
      } else {
        document.body.classList.remove('theme-dark');
        localStorage.setItem('theme', 'medical');
      }
    };

    onMounted(() => {
      const savedTheme = localStorage.getItem('theme') || 'medical';
      if (savedTheme === 'dark') {
        isDark.value = true;
        document.body.classList.add('theme-dark');
      } else {
        isDark.value = false;
        document.body.classList.remove('theme-dark');
      }
    });

    return {
      menuOpen,
      toggleMenu,
      isDark,
      toggleTheme
    };
  }
};
</script>

<style scoped>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: all 0.15s ease-out;
}
.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-8px);
  opacity: 0;
}
</style>
