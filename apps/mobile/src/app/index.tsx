import { useState } from "react";
import { Linking,Pressable,StyleSheet,Text,View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
export default function Home(){
 const [message,setMessage]=useState("");
 const url=process.env.EXPO_PUBLIC_MAESTRO_WEB_URL;
 const valid=typeof url==="string"&&/^https:\/\//i.test(url);
 async function open(){if(!valid||!url)return;try{await Linking.openURL(url)}catch{setMessage("No se pudo abrir el navegador.")}}
 return <SafeAreaView style={styles.root}><View style={styles.main}><Text style={styles.brand}>maestro.</Text><Text style={styles.title}>Tu segundo cerebro</Text><Text style={styles.body}>La experiencia móvil operativa es la PWA de MAESTRO OS. Usa el acceso web para iniciar sesión con Neon y sincronizar tus datos. La aplicación nativa todavía está en desarrollo.</Text><Pressable disabled={!valid} onPress={()=>void open()} style={[styles.button,!valid&&{opacity:.5}]}><Text style={styles.label}>Abrir MAESTRO OS</Text></Pressable><Text style={styles.body}>{message||(!valid?"Falta configurar la URL HTTPS del entorno de Maestro.":"")}</Text></View></SafeAreaView>
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:"#fafaf8"},main:{flex:1,justifyContent:"center",padding:24,gap:18},brand:{fontSize:26,fontWeight:"800",color:"#315d4b"},title:{fontSize:36,fontWeight:"700",color:"#20231f"},body:{fontSize:16,lineHeight:24,color:"#60665e"},button:{padding:16,backgroundColor:"#315d4b",borderRadius:12,alignItems:"center"},label:{fontSize:16,fontWeight:"700",color:"#fff"}});
