import {REST, Routes} from 'discord.js';
import {config,required} from './config.js';
import {commands} from './commands.js';
required('token','clientId');
const rest=new REST({version:'10'}).setToken(config.token);
const route=config.devGuild?Routes.applicationGuildCommands(config.clientId,config.devGuild):Routes.applicationCommands(config.clientId);
await rest.put(route,{body:commands});
console.log(`Registered ${commands.length} slash commands ${config.devGuild?'in development guild '+config.devGuild:'globally'}.`);
