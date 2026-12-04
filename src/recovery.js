// Separate in-memory client prevents a recovery session from becoming the app session.
export class RecoveryFlow {
  constructor(client){this.client=client;this.verified=false;this.email='';}
  async send(email,redirectTo){this.verified=false;this.email=email;const {error}=await this.client.auth.resetPasswordForEmail(email,{redirectTo});if(error)throw error;}
  async verify(token){this.verified=false;const {data,error}=await this.client.auth.verifyOtp({email:this.email,token,type:'recovery'});if(error)throw error;if(!data.session)throw Error('Sessão de recuperação inválida.');this.verified=true;}
  async reset(password){if(!this.verified)throw Error('Valide um código antes de trocar a senha.');const {error}=await this.client.auth.updateUser({password});if(error)throw error;this.verified=false;const result=await this.client.auth.signOut();if(result.error)throw result.error;}
}
